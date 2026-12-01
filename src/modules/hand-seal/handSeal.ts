import type { HandLandmarkerResult } from '@mediapipe/tasks-vision'

const RELEASE_MS = 250
const MAX_SAMPLE_GAP_MS = 250

type Point = { x: number; y: number; z: number }

function jointCosine(points: Point[], baseIndex: number, jointIndex: number, tipIndex: number) {
  const base = points[baseIndex]
  const joint = points[jointIndex]
  const tip = points[tipIndex]
  const baseX = base.x - joint.x
  const baseY = base.y - joint.y
  const baseZ = base.z - joint.z
  const tipX = tip.x - joint.x
  const tipY = tip.y - joint.y
  const tipZ = tip.z - joint.z

  return (baseX * tipX + baseY * tipY + baseZ * tipZ) /
    (Math.hypot(baseX, baseY, baseZ) * Math.hypot(tipX, tipY, tipZ))
}

export function matchesHandSeal({ landmarks, worldLandmarks }: Pick<HandLandmarkerResult, 'landmarks' | 'worldLandmarks'>) {
  if (landmarks.length !== 2 || worldLandmarks.length !== 2) return false

  return worldLandmarks.every((hand, index) => {
    const image = landmarks[index]
    // Use 3D joint angles for finger curl and image coordinates for pointing up.
    const indexUp = image[8].y < image[6].y && jointCosine(hand, 5, 6, 8) < -0.8
    const middleUp = image[12].y < image[10].y && jointCosine(hand, 9, 10, 12) < -0.8
    const ringFolded = jointCosine(hand, 13, 14, 16) > -0.35
    const littleFolded = jointCosine(hand, 17, 18, 20) > -0.35

    return indexUp && middleUp && ringFolded && littleFolded
  })
}

export function createSealGate({ requireRelease = false } = {}) {
  let releaseSince: number | undefined
  let lastSample = -Infinity
  let latched = requireRelease

  return (matches: boolean, now: number): 'ready' | 'trigger' | 'release' => {
    // Rearming needs continuous observations after a camera or tab stall.
    if (now - lastSample > MAX_SAMPLE_GAP_MS) releaseSince = undefined
    lastSample = now

    if (!latched) {
      if (!matches) return 'ready'
      latched = true
      return 'trigger'
    }

    if (matches) {
      releaseSince = undefined
      return 'release'
    }

    releaseSince ??= now
    if (now - releaseSince < RELEASE_MS) return 'release'
    releaseSince = undefined
    latched = false
    return 'ready'
  }
}
