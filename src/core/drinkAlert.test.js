// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { createApp } from 'vue'

// 喝水偵測的判斷（兩口以上、兩分鐘內）住在 stores/session.js 裡，沒有單獨匯出；
// 這裡鎖住它對外的契約：新欄位只是一個數字，預設 0，而且是 state 的一部分。
import { useSession } from '../stores/session.js'

describe('喝水提醒的狀態欄位', () => {
  it('drinkAlertAt 預設是 0（沒有提醒）', () => {
    const el = document.createElement('div')
    const app = createApp({ template: '<i/>' })
    app.mount(el)
    const s = useSession().state
    expect(s.drinkAlertAt).toBe(0)
    app.unmount()
  })
})
