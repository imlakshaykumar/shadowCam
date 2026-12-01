import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  buildCustomHandSign,
  describeImageHandPose,
  describeWorldHandPose,
  matchesCustomHandSign,
} from '../src/modules/hand-seal/customHandSign.ts'
import { createSealGate, matchesHandSeal } from '../src/modules/hand-seal/handSeal.ts'

function hand({ open = false, upsideDown = false } = {}) {
  const points = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }))
  const direction = upsideDown ? -1 : 1

  for (const base of [5, 9, 13, 17]) {
    points[base + 1] = { x: 0, y: -direction, z: 0 }
    points[base + 3] = open || base < 13
      ? { x: 0, y: -2 * direction, z: 0 }
      : { x: 0, y: -direction, z: -1 }
  }

  return points
}

function matches(...hands) {
  return matchesHandSeal({ landmarks: hands, worldLandmarks: hands })
}

test('the seal requires two upright hands with two raised fingers each', () => {
  assert.equal(matches(hand(), hand()), true)
  assert.equal(matches(hand()), false)
  assert.equal(matches(hand(), hand({ open: true })), false)
  assert.equal(matches(hand(), hand({ upsideDown: true })), false)
})

test('the first matching frame triggers the effect', () => {
  const observe = createSealGate()
  assert.equal(observe(false, 0), 'ready')
  assert.equal(observe(true, 100), 'trigger')
  assert.equal(observe(false, 200), 'release')
})

test('a held seal fires once and a short detection loss does not rearm it', () => {
  const observe = createSealGate()
  assert.equal(observe(true, 0), 'trigger')
  for (let now = 200; now <= 3000; now += 200) assert.equal(observe(true, now), 'release')
  assert.equal(observe(false, 3100), 'release')
  assert.equal(observe(true, 3200), 'release')
  assert.equal(observe(false, 3300), 'release')
  assert.equal(observe(false, 3499), 'release')
  assert.equal(observe(false, 3550), 'ready')
  assert.equal(observe(true, 3600), 'trigger')
})

test('gaps in sampled frames restart the release timer', () => {
  const observe = createSealGate()
  assert.equal(observe(true, 1500), 'trigger')
  assert.equal(observe(false, 1600), 'release')
  assert.equal(observe(false, 2000), 'release')
  assert.equal(observe(false, 2200), 'release')
  assert.equal(observe(false, 2250), 'ready')
})

function imageHand(x = 0.25, folded = false) {
  const points = [{ x, y: 0.64, z: 0 }]
  for (const [index, spread] of [-0.065, -0.035, 0, 0.025, 0.05].entries()) {
    points.push({ x: x + spread, y: index === 0 ? 0.60 : 0.51, z: 0 })
    for (let segment = 0; segment < 3; segment += 1) {
      const previous = points.at(-1)
      points.push({ x: previous.x + spread * 0.15, y: previous.y - 0.04, z: previous.z })
    }
    if (folded) foldFinger(points, index * 4 + 1)
  }
  return points
}

function foldFinger(points, base) {
  const joint = points[base + 1]
  points[base + 2] = { x: joint.x, y: joint.y + 0.005, z: joint.z - 0.04 }
  points[base + 3] = { x: joint.x, y: joint.y + 0.045, z: joint.z - 0.04 }
}

function changeHandProportions(points) {
  const resized = [points[0]]
  const wrist = points[0]
  for (const [finger, scale] of [1.8, 0.55, 1.5, 1.2, 0.65].entries()) {
    const base = finger * 4 + 1
    const knuckle = points[base]
    resized.push({ x: wrist.x + (knuckle.x - wrist.x) * 1.4, y: knuckle.y, z: knuckle.z })
    for (const [segment, length] of [1.2, 0.85, 0.95].entries()) {
      const start = points[base + segment]
      const end = points[base + segment + 1]
      const previous = resized.at(-1)
      resized.push({
        x: previous.x + (end.x - start.x) * scale * length,
        y: previous.y + (end.y - start.y) * scale * length,
        z: previous.z + (end.z - start.z) * scale * length,
      })
    }
  }
  return resized
}

test('older saved signs still match in image coordinates', () => {
  const hands = [imageHand(), imageHand(0.66, true)]
  const pose = describeImageHandPose(hands, 16 / 9)
  const sign = { space: 'image', examples: Array(8).fill(pose) }

  const shifted = hands.toReversed().map((points) => points.map(({ x, y, z }) => ({
    x: x * 0.7 + 0.2,
    y: y * 0.7 + 0.1,
    z: z * 0.7,
  })))
  assert.equal(matchesCustomHandSign(describeImageHandPose(shifted, 16 / 9), sign), true)
  assert.equal(matchesCustomHandSign(describeImageHandPose([imageHand(), imageHand(0.43, true)], 16 / 9), sign), false)
})

test('a 3D sign matches after a 90-degree turn, translation, scaling, and hand reordering', () => {
  const hands = [imageHand(), imageHand(0.66, true)]
  hands[0][8].z = 0.04
  const sign = buildCustomHandSign(Array(8).fill(describeWorldHandPose(hands)))
  assert.ok(sign)

  const sideways = hands.toReversed().map((hand) => hand.map(({ x, y, z }) => ({
    x: z * 0.7 + 0.04,
    y: y * 0.7 + 0.01,
    z: -x * 0.7 + 0.02,
  })))
  assert.equal(matchesCustomHandSign(describeWorldHandPose(sideways), sign), true)
  assert.equal(matchesCustomHandSign(describeWorldHandPose([sideways[0]]), sign), false)
  assert.equal(matchesCustomHandSign(describeWorldHandPose([imageHand(), imageHand(0.66)]), sign), false)
})

test('capture requires enough consistent examples and can learn a single hand', () => {
  const open = describeWorldHandPose([imageHand()])
  const folded = describeWorldHandPose([imageHand(0.25, true)])
  assert.equal(buildCustomHandSign(Array(5).fill(open)), null)
  assert.equal(buildCustomHandSign([...Array(6).fill(open), ...Array(6).fill(folded)]), null)
  const sign = buildCustomHandSign([...Array(2).fill(folded), ...Array(8).fill(open)])
  assert.ok(sign)
  assert.equal(matchesCustomHandSign(open, sign), true)
  assert.equal(matchesCustomHandSign(folded, sign), false)
  assert.equal(matchesCustomHandSign(describeWorldHandPose([]), sign), false)
})

test('an existing 3D recording matches a hand with different palm width and individual finger lengths', () => {
  const original = imageHand()
  foldFinger(original, 9)
  const sign = { space: 'world', examples: Array(8).fill(describeWorldHandPose([original])) }
  const otherHand = changeHandProportions(original)
  assert.equal(matchesCustomHandSign(describeWorldHandPose([otherHand]), sign), true)

  foldFinger(otherHand, 17)
  assert.equal(matchesCustomHandSign(describeWorldHandPose([otherHand]), sign), false)
})

test('the recorded finger shape can be made with the opposite hand', () => {
  const original = imageHand()
  foldFinger(original, 5)
  const sign = buildCustomHandSign(Array(8).fill(describeWorldHandPose([original])))
  assert.ok(sign)

  const mirrored = original.map(({ x, y, z }) => ({ x: 1 - x, y, z }))
  assert.equal(matchesCustomHandSign(describeWorldHandPose([mirrored]), sign), true)
})

test('recording can arm the trigger only after the user releases the captured pose', () => {
  const observe = createSealGate({ requireRelease: true })
  for (const now of [0, 100, 200, 300, 400, 500, 600]) assert.equal(observe(true, now), 'release')
  assert.equal(observe(false, 700), 'release')
  assert.equal(observe(false, 850), 'release')
  assert.equal(observe(false, 950), 'ready')
  assert.equal(observe(true, 1000), 'trigger')
})
