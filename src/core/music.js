// 背景音樂：用 Web Audio 現場合成的簡單循環（沒有音檔、不連網）。
const SCALES = {
  calm: { notes: [0, 2, 4, 7, 9, 12, 9, 7], base: 196, step: 600, type: 'sine', gain: 0.05 },
  adventure: { notes: [0, 4, 7, 12, 7, 4, 9, 5, 0, 7, 12, 16], base: 220, step: 280, type: 'triangle', gain: 0.06 },
}
const hz = (base, semi) => base * 2 ** (semi / 12)

/** @returns {{start(style:string):boolean, stop():void}} */
export function createMusic(getCtx) {
  let timer = 0
  let i = 0
  function stop() { clearInterval(timer); timer = 0 }
  function start(style) {
    stop()
    const sc = SCALES[style]
    const ctx = getCtx?.()
    if (!sc || !ctx) return false
    const play = () => {
      try {
        if (ctx.state === 'suspended') ctx.resume?.()
        const t = ctx.currentTime
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = sc.type
        osc.frequency.value = hz(sc.base, sc.notes[i % sc.notes.length])
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(sc.gain, t + 0.03)
        g.gain.exponentialRampToValueAtTime(0.0001, t + (sc.step / 1000) * 1.6)
        osc.connect(g)
        g.connect(ctx.destination)
        osc.start(t)
        osc.stop(t + (sc.step / 1000) * 1.7)
        i += 1
      } catch { /* 音訊失敗就靜音，不影響遊戲 */ }
    }
    play()
    timer = setInterval(play, sc.step)
    return true
  }
  return { start, stop }
}
