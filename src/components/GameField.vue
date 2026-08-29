<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import type { GameConfig } from '@/config'
import { GAME_DIMENSIONS, useGameRuntime } from '@/game/useGameRuntime'

const props = defineProps<{
  config: GameConfig
}>()

const field = ref<HTMLElement | null>(null)
const { status, playerBottom, obstacles, start, setFieldWidth } = useGameRuntime(() => props.config)

const message = computed(() => {
  if (status.value === 'running') return 'Прыжок — пробел'
  if (status.value === 'game-over') return 'Столкновение'
  return 'Приготовьтесь к забегу'
})

const actionLabel = computed(() => (status.value === 'game-over' ? 'Ещё раз' : 'Начать игру'))

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (!field.value) return

  setFieldWidth(field.value.clientWidth)
  resizeObserver = new ResizeObserver(([entry]) => {
    if (entry) setFieldWidth(entry.contentRect.width)
  })
  resizeObserver.observe(field.value)
})

onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<template>
  <section class="game" aria-labelledby="game-heading">
    <header class="game__header">
      <div>
        <p class="eyebrow">Runtime preview</p>
        <h2 id="game-heading">Endless runner</h2>
      </div>
      <div class="status" :data-state="status" role="status">
        <span class="status__dot" aria-hidden="true"></span>
        {{ message }}
      </div>
    </header>

    <div ref="field" class="field" :class="`field--${status}`">
      <div class="sky-glow" aria-hidden="true"></div>
      <div class="cloud cloud--one" aria-hidden="true"></div>
      <div class="cloud cloud--two" aria-hidden="true"></div>

      <div
        class="player"
        :class="{ 'player--running': status === 'running' }"
        :style="{
          left: `${GAME_DIMENSIONS.playerX}px`,
          bottom: `${playerBottom}px`,
          width: `${GAME_DIMENSIONS.playerSize}px`,
          height: `${GAME_DIMENSIONS.playerSize}px`,
        }"
        aria-label="Игрок"
      >
        <span class="player__eye"></span>
      </div>

      <div
        v-for="obstacle in obstacles"
        :key="obstacle.id"
        class="obstacle"
        :style="{
          transform: `translateX(${obstacle.x}px)`,
          width: `${GAME_DIMENSIONS.obstacleWidth}px`,
          height: `${obstacle.height}px`,
        }"
        aria-hidden="true"
      ></div>

      <div class="ground" aria-hidden="true"></div>

      <div v-if="status !== 'running'" class="game__overlay">
        <p>{{ message }}</p>
        <button type="button" @click="start">{{ actionLabel }}</button>
      </div>
    </div>

    <p class="game__hint">
      <kbd>Space</kbd>
      <span>прыжок во время активной сессии</span>
    </p>
  </section>
</template>
