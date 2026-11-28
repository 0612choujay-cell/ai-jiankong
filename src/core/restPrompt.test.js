import { describe, it, expect } from 'vitest'
import { createRestDetector, playChime } from './restPrompt.js'

describe('restPrompt：打哈欠／伸懶腰要持續夠久才算', () => {
  it('嘴巴張大持續 1 秒以上 → 打哈欠；一瞬間張嘴不算', () => {
    const d = createRestDetector()
    expect(d.pushFace(0, 0.8)).toBe(false)
    expect(d.pushFace(500, 0.8)).toBe(false)
    expect(d.pushFace(1000, 0.8)).toBe(true)
    const d2 = createRestDetector()
    d2.pushFace(0, 0.8)
    d2.pushFace(500, 0.1) // 中途闔上就重新計時
    expect(d2.pushFace(1200, 0.8)).toBe(false)
  })
  it('雙手高舉持續 1 秒以上 → 伸懶腰', () => {
    const d = createRestDetector()
    d.pushPose(0, true)
    expect(d.pushPose(600, true)).toBe(false)
    expect(d.pushPose(1100, true)).toBe(true)
  })
  it('讀數之間斷太久會重新計時；沒有數值就當沒有', () => {
    const d = createRestDetector()
    d.pushPose(0, true)
    expect(d.pushPose(5000, true)).toBe(false)
    expect(d.pushFace(0, undefined)).toBe(false)
  })
  it('playChime 沒有 AudioContext 時回傳 false，有的話回傳 true', () => {
    expect(playChime(null)).toBe(false)
    const node = { connect() {}, start() {}, stop() {}, frequency: {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } }
    const ctx = { currentTime: 0, state: 'running', destination: {}, createOscillator: () => ({ ...node }), createGain: () => ({ ...node }) }
    expect(playChime(ctx)).toBe(true)
  })
})
