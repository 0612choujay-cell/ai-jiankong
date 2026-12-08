<template>
  <section class="hero-setup" aria-label="我的英雄">
    <h3>我的英雄</h3>
    <div class="hs-body">
      <div class="hero-preview">
        <iframe :key="previewKey" class="hp-frame" src="/quest/?hero=1" title="騎士" tabindex="-1" aria-hidden="true" />
        <div class="hp-name">騎士</div>
        <button class="opt hp-gear-btn" type="button" @click="gearOpen = true">👕 換裝備</button>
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
    <div v-if="gearOpen" class="gear-overlay">
      <iframe class="gear-frame" src="/quest/?gear=1" title="換裝備" />
      <button class="opt gear-back" type="button" @click="closeGear">返回</button>
    </div>
  </section>
</template>

<script setup>
import { HERO_CLASSES, MUSIC, TEXT_SIZES, CAM_SIZES } from '../core/heroSetup.js'
import { createMusic } from '../core/music.js'
import { getSharedCtx, unlockAudioFromGesture } from '../core/sharedAudio.js'
import { ref } from 'vue'
import { heroSetup, updateSetup } from '../stores/heroSetup.js'

const gearOpen = ref(false)
const previewKey = ref(0)
function closeGear() { gearOpen.value = false; previewKey.value += 1 }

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

.hero-preview { flex: 0 0 140px; text-align: center; padding: 10px 6px; background: #f4a98a; box-shadow: 0 0 0 3px #262626; }
.hp-frame { width: 128px; height: 128px; border: 0; background: transparent; pointer-events: none; }
.hp-gear-btn { margin-top: 8px; }
.gear-overlay { position: fixed; inset: 0; z-index: 100; background: #2a2018; }
.gear-frame { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.gear-back { position: absolute; right: 16px; bottom: 16px; min-height: 48px; padding: 0 24px; font-size: 20px; }
.hp-name { margin-top: 6px; font-weight: 700; }
.hs-options { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.g-label { min-width: 3.2em; font-weight: 700; }
.opt { margin: 4px; min-height: 40px; padding: 0 12px; font-size: 18px; }
.opt.on { background: #fff4e0; }
</style>
