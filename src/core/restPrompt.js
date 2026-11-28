/**
 * 打哈欠／伸懶腰 → 提示「要休息嗎」。
 *
 * 只看兩個已經算好的純量（臉部 jawOpen 分數、雙手是否高舉過肩），不碰任何座標，
 * 所以隱私界線跟 poseMetrics()／faceMetrics() 一樣：原始資料不會離開 inferenceService。
 * 必須「持續」一小段時間才算，避免說話、張一下嘴或舉手拿東西就誤報。
 */
export const YAWN_JAW_OPEN = 0.6
export const HOLD_MS = 1000
// 兩筆讀數之間空超過這麼久，就當作中間斷掉、重新計時。
const MAX_GAP_MS = 1500
// 提示出現後多久沒按就收掉；收掉（或按了休息）之後多久內不再提示。
export const REST_PROMPT_MS = 30_000
export const REST_COOLDOWN_MS = 60_000

export function createRestDetector() {
  const since = { yawn: null, stretch: null }
  const last = { yawn: 0, stretch: 0 }
  function feed(kind, on, t) {
    if (!on || (since[kind] !== null && t - last[kind] > MAX_GAP_MS)) since[kind] = null
    if (on) {
      if (since[kind] === null) since[kind] = t
      last[kind] = t
      return t - since[kind] >= HOLD_MS
    }
    return false
  }
  return {
    /** @returns {boolean} 打哈欠持續夠久 */
    pushFace(t, jawOpen) { return feed('yawn', typeof jawOpen === 'number' && jawOpen >= YAWN_JAW_OPEN, t) },
    /** @returns {boolean} 伸懶腰（雙手高舉）持續夠久 */
    pushPose(t, armsUp) { return feed('stretch', armsUp === true, t) },
    reset() { since.yawn = since.stretch = null },
  }
}

/** 兩個輕輕的上行音，跟敲鑼（分心警報）聽起來不同。@returns {boolean} 有沒有真的送出聲音。 */
export function playChime(ctx) {
  if (!ctx) return false
  try {
    if (ctx.state === 'suspended') ctx.resume?.()
    const t0 = ctx.currentTime
    for (const [i, hz] of [660, 880].entries()) {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.value = hz
      const t = t0 + i * 0.22
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
      osc.connect(g)
      g.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.75)
    }
    return true
  } catch {
    return false
  }
}
