// 使用者自選的英雄設定：職業、裝備、音樂、顯示。只存在這台 iPad 的 localStorage。
export const HERO_CLASSES = [
  { id: 'warrior', emoji: '🛡️', name: '戰士' },
  { id: 'mage', emoji: '🧙', name: '法師' },
  { id: 'ranger', emoji: '🏹', name: '弓手' },
]
export const WEAPONS = [
  { id: 'sword', emoji: '⚔️', name: '長劍' },
  { id: 'staff', emoji: '🪄', name: '法杖' },
  { id: 'bow', emoji: '🏹', name: '長弓' },
]
export const ARMORS = [
  { id: 'cloth', emoji: '👘', name: '布衣' },
  { id: 'leather', emoji: '🥋', name: '皮甲' },
  { id: 'plate', emoji: '🦺', name: '鐵甲' },
]
export const MUSIC = [
  { id: 'off', name: '關閉' },
  { id: 'calm', name: '平靜' },
  { id: 'adventure', name: '冒險' },
]
export const TEXT_SIZES = [{ id: 'normal', name: '標準' }, { id: 'large', name: '放大' }]
export const CAM_SIZES = [{ id: 'half', name: '一半' }, { id: 'small', name: '小一點' }]

const KEY = 'focus-quest:hero-setup'
export const DEFAULT_SETUP = {
  cls: 'warrior', weapon: 'sword', armor: 'leather', music: 'off', text: 'normal', cam: 'small', chosen: false,
}

const ids = (list) => list.map((x) => x.id)
const pick = (v, list, fallback) => (ids(list).includes(v) ? v : fallback)

/** 讀取設定；壞掉或讀不到就用預設值。 */
export function loadSetup(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage.getItem(KEY) ?? 'null')
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETUP }
    return {
      cls: pick(raw.cls, HERO_CLASSES, DEFAULT_SETUP.cls),
      weapon: pick(raw.weapon, WEAPONS, DEFAULT_SETUP.weapon),
      armor: pick(raw.armor, ARMORS, DEFAULT_SETUP.armor),
      music: pick(raw.music, MUSIC, DEFAULT_SETUP.music),
      text: pick(raw.text, TEXT_SIZES, DEFAULT_SETUP.text),
      cam: pick(raw.cam, CAM_SIZES, DEFAULT_SETUP.cam),
      chosen: raw.chosen === true,
    }
  } catch {
    return { ...DEFAULT_SETUP }
  }
}

export function saveSetup(setup, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify({ ...setup, chosen: true })); return true } catch { return false }
}

/** 把顯示選項套到整個頁面（放大字體、鏡頭區域大小）。 */
export function applyDisplay(setup, root = globalThis.document?.documentElement) {
  if (!root) return
  root.dataset.text = setup.text
  root.dataset.cam = setup.cam
}
