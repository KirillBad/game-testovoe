<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { GameConfig } from '@/config'
import { GAME_DIMENSIONS, useGameRuntime } from '@/game/useGameRuntime'

const props = defineProps<{
  config: GameConfig
}>()

const field = ref<HTMLElement | null>(null)
const { status, playerBottom, obstacles, score, bestScore, start, pause, resume, setFieldWidth } =
  useGameRuntime(() => props.config)

const toScorePoints = (distance: number) => Math.floor(distance / 10)
const displayedScore = computed(() => toScorePoints(score.value))
const displayedBestScore = computed(() => toScorePoints(bestScore.value))

const message = computed(() => {
  if (status.value === 'running') return 'Прыжок — пробел'
  if (status.value === 'paused') return 'Игра на паузе'
  if (status.value === 'game-over') return 'Столкновение'
  return 'Приготовьтесь к забегу'
})

const actionLabel = computed(() => {
  if (status.value === 'paused') return 'Продолжить'
  return status.value === 'game-over' ? 'Ещё раз' : 'Начать игру'
})

const handleAction = () => {
  if (status.value === 'paused') {
    resume()
    return
  }

  start()
}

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
  <section
    class="overflow-hidden rounded-[28px] border border-[rgba(139,157,199,0.18)] bg-[rgba(13,25,46,0.82)] p-[clamp(18px,3vw,30px)] shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-[18px]"
    aria-labelledby="game-heading"
  >
    <header
      class="mb-5.5 flex items-center justify-between gap-5 max-[620px]:flex-col max-[620px]:items-start"
    >
      <div>
        <p class="mb-2.5 text-[0.72rem] font-extrabold tracking-[0.18em] text-[#70e6c1] uppercase">
          Runtime preview
        </p>
        <h2 id="game-heading" class="text-[clamp(1.5rem,3vw,2.2rem)] tracking-[-0.04em]">
          Endless runner
        </h2>
      </div>
      <div
        class="flex items-center gap-2.25 whitespace-nowrap rounded-full border border-[rgba(148,166,205,0.18)] bg-[rgba(5,12,25,0.55)] px-3.5 py-2.5 text-[0.82rem] text-[#aab7ce]"
        role="status"
      >
        <span
          class="size-1.75 rounded-full shadow-[0_0_0_4px_rgba(135,148,171,0.12)]"
          :class="{
            'bg-[#4de5ae] shadow-[0_0_0_4px_rgba(77,229,174,0.12)] motion-safe:animate-pulse':
              status === 'running',
            'bg-[#ff6b7a] shadow-[0_0_0_4px_rgba(255,107,122,0.12)]': status === 'game-over',
            'bg-[#ffca70] shadow-[0_0_0_4px_rgba(255,202,112,0.12)]': status === 'paused',
            'bg-[#8794ab]': status === 'idle',
          }"
          aria-hidden="true"
        ></span>
        {{ message }}
      </div>
    </header>

    <div
      class="mb-3.5 flex gap-2.5 max-[620px]:grid max-[620px]:grid-cols-2"
      aria-label="Результаты забега"
    >
      <div
        class="flex min-w-42.5 items-baseline gap-3 rounded-[10px] border border-[rgba(148,166,205,0.14)] bg-[rgba(5,12,25,0.35)] px-3 py-2.25 max-[620px]:min-w-0 max-[620px]:flex-col max-[620px]:items-start max-[620px]:gap-1"
      >
        <span class="text-[0.68rem] font-bold tracking-[0.04em] text-[#8292ae] uppercase">
          {{ status === 'game-over' ? 'Финальный счёт' : 'Текущий счёт' }}
        </span>
        <strong
          class="ml-auto font-mono text-base font-extrabold tracking-[0.06em] text-[#dce6fa] max-[620px]:ml-0"
        >
          {{ displayedScore.toString().padStart(5, '0') }}
        </strong>
      </div>
      <div
        class="flex min-w-42.5 items-baseline gap-3 rounded-[10px] border border-[rgba(148,166,205,0.14)] bg-[rgba(5,12,25,0.35)] px-3 py-2.25 max-[620px]:min-w-0 max-[620px]:flex-col max-[620px]:items-start max-[620px]:gap-1"
      >
        <span class="text-[0.68rem] font-bold tracking-[0.04em] text-[#8292ae] uppercase">
          Лучший результат
        </span>
        <strong
          class="ml-auto font-mono text-base font-extrabold tracking-[0.06em] text-[#70e6c1] max-[620px]:ml-0"
        >
          {{ displayedBestScore.toString().padStart(5, '0') }}
        </strong>
      </div>
    </div>

    <div
      ref="field"
      class="relative isolate h-[min(390px,52vw)] min-h-67.5 overflow-hidden rounded-[20px] border border-[rgba(162,186,228,0.15)] bg-[linear-gradient(180deg,#18294b_0%,#112b42_68%,#173a3b_100%)] max-[620px]:min-h-62.5"
      @mouseleave="pause"
    >
      <div
        class="absolute -top-27.5 right-[10%] size-72.5 rounded-full bg-[rgba(255,216,130,0.14)] blur-md"
        aria-hidden="true"
      ></div>
      <div
        class="absolute top-[24%] left-[18%] h-5.5 w-30 rounded-full bg-[rgba(206,224,255,0.09)] blur-[1px]"
        aria-hidden="true"
      ></div>
      <div
        class="absolute top-[40%] right-[15%] h-5.5 w-20.5 rounded-full bg-[rgba(206,224,255,0.09)] blur-[1px]"
        aria-hidden="true"
      ></div>

      <div
        class="absolute z-20 rounded-[13px_13px_11px_11px] border-[3px] border-[#07101f] bg-[#788cff] shadow-[inset_-7px_-7px_0_rgba(33,46,131,0.25),0_8px_18px_rgba(3,9,23,0.25)] will-change-[bottom]"
        :class="{ '-rotate-2': status === 'running' }"
        :style="{
          left: `${GAME_DIMENSIONS.playerX}px`,
          bottom: `${playerBottom}px`,
          width: `${GAME_DIMENSIONS.playerSize}px`,
          height: `${GAME_DIMENSIONS.playerSize}px`,
        }"
        aria-label="Игрок"
      >
        <span
          class="absolute top-2.25 right-2 size-1.75 rounded-full border-2 border-[#07101f] bg-white"
        ></span>
      </div>

      <div
        v-for="obstacle in obstacles"
        :key="obstacle.id"
        class="absolute bottom-0 left-0 rounded-[9px_9px_3px_3px] border-[3px] border-[#07101f] bg-[linear-gradient(135deg,#ffca70,#ff796e)] shadow-[inset_-7px_0_rgba(128,47,49,0.18),0_8px_18px_rgba(3,9,23,0.2)] will-change-transform"
        :style="{
          transform: `translateX(${obstacle.x}px)`,
          width: `${GAME_DIMENSIONS.obstacleWidth}px`,
          height: `${obstacle.height}px`,
        }"
        aria-hidden="true"
      ></div>

      <div
        class="absolute right-0 bottom-0 left-0 -z-10 h-1.5 bg-[#64dfb3] shadow-[0_-10px_32px_rgba(65,223,173,0.13)] after:absolute after:top-3 after:right-0 after:left-0 after:h-17.5 after:bg-[linear-gradient(90deg,rgba(101,224,180,0.13)_1px,transparent_1px)] after:bg-size-[32px_100%] after:content-['']"
        aria-hidden="true"
      ></div>

      <div
        v-if="status !== 'running'"
        class="absolute inset-0 z-40 grid place-content-center justify-items-center bg-[rgba(7,16,31,0.32)] backdrop-blur-[3px]"
      >
        <p class="mb-3.5 font-bold text-[#dce6fa]">{{ message }}</p>
        <strong
          v-if="status === 'game-over'"
          class="-mt-1.5 mb-4.5 text-[1.7rem] tracking-[-0.04em] text-[#70e6c1]"
        >
          {{ displayedScore }} очков
        </strong>
        <button
          type="button"
          class="cursor-pointer rounded-xl bg-[#70e6c1] px-5.5 py-3.25 font-extrabold text-[#06131b] shadow-[0_8px_26px_rgba(39,212,160,0.24)] transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(39,212,160,0.32)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none"
          @click="handleAction"
        >
          {{ actionLabel }}
        </button>
      </div>
    </div>

    <p class="mt-4 ml-0.5 flex items-center gap-2.5 text-[0.82rem] text-[#8999b5]">
      <kbd
        class="rounded-[7px] border border-[rgba(156,177,216,0.26)] border-b-[3px] bg-[#101d34] px-2.5 py-1 font-mono text-[0.72rem] font-bold text-[#d8e3f6]"
      >
        Space
      </kbd>
      <span>прыжок во время активной сессии</span>
    </p>
  </section>
</template>
