import { reactive } from 'vue'
import { loadSetup, saveSetup, applyDisplay } from '../core/heroSetup.js'

// 全 App 共用一份英雄設定（任務畫面改、戰鬥畫面讀）。
export const heroSetup = reactive(loadSetup())

export function updateSetup(patch) {
  Object.assign(heroSetup, patch)
  saveSetup(heroSetup)
  heroSetup.chosen = true
  applyDisplay(heroSetup)
}

applyDisplay(heroSetup)

// 這一場在遊戲裡實際撿到的東西（遊戲 iframe 用 postMessage 回報），結算頁直接顯示。
export const questLoot = reactive({ seen: false, gold: 0, kills: 0, items: [] })
