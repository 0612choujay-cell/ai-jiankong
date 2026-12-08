<template>
  <section class="hero-setup" aria-label="我的英雄">
    <h3>我的英雄</h3>
    <div class="hs-body">
      <div class="hero-preview" aria-hidden="true">
        <div class="hp-face">🛡️</div>
        <div class="hp-gear"><span>{{ weaponEmoji }}</span><span>{{ armorEmoji }}</span></div>
        <div class="hp-name">騎士</div>
      </div>
      <div class="hs-options">
        <div v-if="HERO_CLASSES.length > 1" class="group" role="group" aria-label="職業">
          <span class="g-label">職業</span>
          <button
            v-for="c in HERO_CLASSES" :key="c.id" class="opt" :class="{ on: heroSetup.cls === c.id }"
            :aria-pressed="heroSetup.cls === c.id" @click="updateSetup({ cls: c.id })"
          >
            {{ c.emoji }} {{ c.name }}
          </button>
        </div>

        <div v-if="WEAPONS.length > 1" class="group" role="group" aria-label="武器">
          <span class="g-label">武器</span>
          <button
            v-for="w in WEAPONS" :key="w.id" class="opt" :class="{ on: heroSetup.weapon === w.id }"
            :aria-pressed="heroSetup.weapon === w.id" @click="updateSetup({ weapon: w.id })"
          >
            {{ w.emoji }} {{ w.name }}
          </button>
        </div>

        <div class="group" role="group" aria-label="護甲">
          <span class="g-label">護甲</span>
          <button
            v-for="a in ARMORS" :key="a.id" class="opt" :class="{ on: heroSetup.armor === a.id }"
            :aria-pressed="heroSetup.armor === a.id" @click="updateSetup({ armor: a.id })"
          >
            {{ a.emoji }} {{ a.name }}
          </button>
        </div>

        <div class="group" role="group" aria-label="音樂">
          <span class="g-label">音樂</span>
          <button
            v-for="m in MUSIC" :key="m.id" class="opt" :class="{ on: heroSetup.music === m.id }"
            :aria-pressed="heroSetup.music === m.id" @click="pickMusic(m.id)"
          >
            {{ m.id === 'off' ? '🔇' : '🎵' }} {{ m.name }}
          </button>
        </div>

        <div class="group" role="group" aria-label="文字大小">
          <span class="g-label">文字</span>
          <button
            v-for="t in TEXT_SIZES" :key="t.id" class="opt" :class="{ on: heroSetup.text === t.id }"
            :aria-pressed="heroSetup.text === t.id" @click="updateSetup({ text: t.id })"
          >
            {{ t.name }}
          </button>
        </div>

        <div class="group" role="group" aria-label="鏡頭大小">
          <span class="g-label">鏡頭</span>
          <button
            v-for="c in CAM_SIZES" :key="c.id" class="opt" :class="{ on: heroSetup.cam === c.id }"
            :aria-pressed="heroSetup.cam === c.id" @click="updateSetup({ cam: c.id })"
          >
            {{ c.name }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { HERO_CLASSES, WEAPONS, ARMORS, MUSIC, TEXT_SIZES, CAM_SIZES } from '../core/heroSetup.js'
import { createMusic } from '../core/music.js'
import { getSharedCtx, unlockAudioFromGesture } from '../core/sharedAudio.js'
import { computed } from 'vue'
import { heroSetup, updateSetup } from '../stores/heroSetup.js'

const weaponEmoji = computed(() => (WEAPONS.find((w) => w.id === heroSetup.weapon) ?? WEAPONS[0]).emoji)
const armorEmoji = computed(() => (ARMORS.find((a) => a.id === heroSetup.armor) ?? ARMORS[0]).emoji)

// 選音樂時先聽一小段（在點擊手勢裡，iOS 才允許出聲）。
const preview = createMusic(getSharedCtx)
let previewTimer = 0
function pickMusic(id) {
  updateSetup({ music: id })
  preview.stop()
  clearTimeout(previewTimer)
  if (id === 'off') return
  unlockAudioFromGesture()
  preview.start(id)
  previewTimer = setTimeout(() => preview.stop(), 3000)
}
</script>

<style scoped>
.hero-setup { display: flex; flex-direction: column; gap: 6px; text-align: left; }
.hero-setup h3 { margin: 0 0 2px; text-align: center; letter-spacing: .15em; }
.hs-body { display: flex; gap: 14px; align-items: flex-start; }
.hero-preview { flex: 0 0 120px; text-align: center; padding: 10px 6px; background: #f7edc6; box-shadow: 0 0 0 3px #262626; }
.hp-face { font-size: 64px; line-height: 1.1; }
.hp-gear { font-size: 28px; display: flex; justify-content: center; gap: 8px; }
.hp-name { margin-top: 6px; font-weight: 700; }
.hs-options { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.g-label { min-width: 3.2em; font-weight: 700; }
.opt { margin: 4px; min-height: 40px; padding: 0 12px; font-size: 18px; }
.opt.on { background: #fff4e0; }
</style>
