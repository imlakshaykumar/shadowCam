const STORAGE_KEY = 'shadow-cam.hand-sign.v2'
const LEGACY_STORAGE_KEY = 'shadow-cam.hand-sign.v1'
const LANDMARKS_PER_HAND = 21
const VALUES_PER_HAND = LANDMARKS_PER_HAND * 3
const MATCH_DISTANCE = 0.24
const FINGER_BASES = [1, 5, 9, 13, 17]
const MAX_HAND_DIRECTION_ERROR = 0.10
const MAX_FINGER_DIRECTION_ERROR = 0.22
const MIN_EXAMPLES = 6
const MAX_EXAMPLES = 12

type Point = { x: number; y: number; z: number }
export type HandPose = number[][]
export type CustomHandSign = { space: 'world' | 'image'; examples: HandPose[] }

function validHands(hands: Point[][]) {
  return hands.length >= 1 && hands.length <= 2 && hands.every((hand) => hand.length === LANDMARKS_PER_HAND)
}

function subtract(first: Point, second: Point): Point {
  return { x: first.x - second.x, y: first.y - second.y, z: first.z - second.z }
}

function dot(first: Point, second: Point) {
  return first.x * second.x + first.y * second.y + first.z * second.z
}

function cross(first: Point, second: Point): Point {
  return {
    x: first.y * second.z - first.z * second.y,
    y: first.z * second.x - first.x * second.z,
    z: first.x * second.y - first.y * second.x,
  }
}

function divide(point: Point, scale: number): Point {
  return { x: point.x / scale, y: point.y / scale, z: point.z / scale }
}

export function describeWorldHandPose(hands: Point[][]): HandPose | null {
  if (!validHands(hands)) return null

  const pose: HandPose = []
  for (const hand of hands) {
    const wrist = hand[0]
    const palmLength = subtract(hand[9], wrist)
    const scale = Math.hypot(palmLength.x, palmLength.y, palmLength.z)
    if (!Number.isFinite(scale) || scale < 0.001) return null

    // Anchor the axes to the palm, so turning the hand rotates the axes with it.
    const forward = divide(palmLength, scale)
    const across = subtract(hand[5], hand[17])
    const palmNormal = cross(forward, across)
    const width = Math.hypot(palmNormal.x, palmNormal.y, palmNormal.z)
    if (!Number.isFinite(width) || width < 0.001) return null

    const normal = divide(palmNormal, width)
    const sideways = cross(normal, forward)
    const coordinates = hand.flatMap((point) => {
      const relative = divide(subtract(point, wrist), scale)
      return [dot(relative, sideways), dot(relative, forward), dot(relative, normal)]
    })
    if (!coordinates.every(Number.isFinite)) return null
    pose.push(coordinates)
  }
  return pose
}

// Older recordings contain image coordinates and retain their original matcher.
export function describeImageHandPose(hands: Point[][], aspectRatio: number): HandPose | null {
  if (!validHands(hands)) return null

  const center = { x: 0, y: 0 }
  let palmSize = 0
  for (const hand of hands) {
    const wrist = hand[0]
    const middleKnuckle = hand[9]
    center.x += wrist.x / hands.length
    center.y += wrist.y / hands.length
    palmSize += Math.hypot(
      (middleKnuckle.x - wrist.x) * aspectRatio,
      middleKnuckle.y - wrist.y,
      (middleKnuckle.z - wrist.z) * aspectRatio,
    ) / hands.length
  }
  if (!Number.isFinite(palmSize) || palmSize < 0.01) return null

  // Share the origin and scale across hands to preserve the space between them.
  const pose = hands.map((hand) => hand.flatMap((point) => [
    (point.x - center.x) * aspectRatio / palmSize,
    (point.y - center.y) / palmSize,
    (point.z - hand[0].z) * aspectRatio / palmSize,
  ]))
  return pose.every((hand) => hand.every(Number.isFinite)) ? pose : null
}

function squaredHandDistance(first: number[], second: number[]) {
  return first.reduce((sum, value, index) => sum + (value - second[index]) ** 2, 0)
}

function positionalPosesMatch(first: HandPose, second: HandPose) {
  if (first.length !== second.length) return false

  const ordered = first.reduce((sum, hand, index) => sum + squaredHandDistance(hand, second[index]), 0)
  // The detector may report two hands in either order.
  const distance = first.length === 2
    ? Math.min(ordered, squaredHandDistance(first[0], second[1]) + squaredHandDistance(first[1], second[0]))
    : ordered
  return distance <= MATCH_DISTANCE ** 2 * LANDMARKS_PER_HAND * first.length
}

function landmarkAt(hand: number[], index: number): Point {
  return { x: hand[index * 3], y: hand[index * 3 + 1], z: hand[index * 3 + 2] }
}

function fingerDirections(hand: number[]): Point[][] | null {
  const fingers: Point[][] = []
  for (const base of FINGER_BASES) {
    const segments: Point[] = []
    for (let joint = base; joint < base + 3; joint += 1) {
      const segment = subtract(landmarkAt(hand, joint + 1), landmarkAt(hand, joint))
      const length = Math.hypot(segment.x, segment.y, segment.z)
      if (length < 0.005) return null
      segments.push(divide(segment, length))
    }
    fingers.push(segments)
  }
  return fingers
}

function directionsMatch(first: Point[][], second: Point[][], normalSign: 1 | -1) {
  let handError = 0
  for (const [fingerIndex, finger] of first.entries()) {
    const otherFinger = second[fingerIndex]
    const fingerError = finger.reduce((sum, segment, index) => {
      const other = otherFinger[index]
      const similarity = segment.x * other.x + segment.y * other.y + segment.z * other.z * normalSign
      return sum + 1 - similarity
    }, 0) / finger.length

    // A different finger shape can matter even when the rest of the hand matches.
    if (fingerError > MAX_FINGER_DIRECTION_ERROR) return false
    handError += fingerError
  }
  return handError / first.length <= MAX_HAND_DIRECTION_ERROR
}

function handShapesMatch(first: number[], second: number[]) {
  const firstDirections = fingerDirections(first)
  const secondDirections = fingerDirections(second)
  if (!firstDirections || !secondDirections) {
    return squaredHandDistance(first, second) <= MATCH_DISTANCE ** 2 * LANDMARKS_PER_HAND
  }

  // Mirroring a hand reverses the palm normal in the palm-relative coordinates.
  return directionsMatch(firstDirections, secondDirections, 1) || directionsMatch(firstDirections, secondDirections, -1)
}

function worldPosesMatch(first: HandPose, second: HandPose) {
  if (first.length !== second.length) return false
  if (first.every((hand, index) => handShapesMatch(hand, second[index]))) return true

  return first.length === 2 && handShapesMatch(first[0], second[1]) && handShapesMatch(first[1], second[0])
}

export function buildCustomHandSign(samples: HandPose[]): CustomHandSign | null {
  if (samples.length < MIN_EXAMPLES) return null

  const middle = samples[Math.floor(samples.length / 2)]
  const consistent = samples.filter((sample) => worldPosesMatch(sample, middle))
  if (consistent.length < MIN_EXAMPLES || consistent.length * 2 <= samples.length) return null
  return { space: 'world', examples: consistent.slice(0, MAX_EXAMPLES) }
}

export function matchesCustomHandSign(pose: HandPose | null, sign: CustomHandSign) {
  if (!pose) return false

  const posesMatch = sign.space === 'world' ? worldPosesMatch : positionalPosesMatch
  return sign.examples.some((example) => posesMatch(pose, example))
}

function readExamples(key: string): HandPose[] | null {
  try {
    const data = localStorage.getItem(key)
    if (!data) return null

    const sign: unknown = JSON.parse(data)
    if (!Array.isArray(sign) || sign.length < MIN_EXAMPLES || sign.length > MAX_EXAMPLES) return null
    if (!Array.isArray(sign[0]) || sign[0].length < 1 || sign[0].length > 2) return null
    const handCount = sign[0].length

    return sign.every((pose) => Array.isArray(pose) && pose.length === handCount && pose.every((hand) =>
      Array.isArray(hand) && hand.length === VALUES_PER_HAND && hand.every(Number.isFinite),
    )) ? sign : null
  } catch {
    return null
  }
}

export function loadCustomHandSign(): CustomHandSign | null {
  const examples = readExamples(STORAGE_KEY)
  if (examples) return { space: 'world', examples }

  const legacyExamples = readExamples(LEGACY_STORAGE_KEY)
  return legacyExamples ? { space: 'image', examples: legacyExamples } : null
}

export function saveCustomHandSign(sign: CustomHandSign | null) {
  try {
    if (sign) {
      localStorage.setItem(sign.space === 'world' ? STORAGE_KEY : LEGACY_STORAGE_KEY, JSON.stringify(sign.examples))
    } else {
      localStorage.removeItem(LEGACY_STORAGE_KEY)
      localStorage.removeItem(STORAGE_KEY)
    }
    return true
  } catch {
    return false
  }
}
