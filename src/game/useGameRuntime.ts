import { onBeforeUnmount, onMounted, readonly, ref, toValue, type MaybeRefOrGetter } from 'vue'

import type { GameConfig } from '@/config'

export type GameStatus = 'idle' | 'running' | 'paused' | 'game-over'

export interface Obstacle {
  id: number
  x: number
  height: number
}

interface ObstacleSpawnInterval {
  minMs: number
  maxMs: number
}

const PLAYER_X = 56
const PLAYER_SIZE = 42
const OBSTACLE_WIDTH = 34
const DEFAULT_FIELD_WIDTH = 900
const MAX_FRAME_DELTA_SECONDS = 0.05

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)

export function useGameRuntime(config: MaybeRefOrGetter<GameConfig>) {
  const status = ref<GameStatus>('idle')
  const playerBottom = ref(0)
  const obstacles = ref<Obstacle[]>([])
  const score = ref(0)
  const bestScore = ref(0)

  let fieldWidth = DEFAULT_FIELD_WIDTH
  let verticalVelocity = 0
  let nextObstacleId = 0
  let timeUntilSpawnMs = 0
  let scheduledSpawnInterval: ObstacleSpawnInterval | null = null
  let previousFrameTime = 0
  let animationFrameId: number | null = null

  const stopLoop = () => {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = null
    }
  }

  const finishGame = () => {
    status.value = 'game-over'
    bestScore.value = Math.max(bestScore.value, score.value)
    stopLoop()
  }

  const collidesWithPlayer = (obstacle: Obstacle) => {
    const overlapsHorizontally =
      obstacle.x < PLAYER_X + PLAYER_SIZE && obstacle.x + OBSTACLE_WIDTH > PLAYER_X
    const overlapsVertically = playerBottom.value < obstacle.height

    return overlapsHorizontally && overlapsVertically
  }

  const scheduleNextObstacle = (currentConfig: GameConfig) => {
    scheduledSpawnInterval = {
      minMs: currentConfig.obstacleSpawnMinMs,
      maxMs: currentConfig.obstacleSpawnMaxMs,
    }
    timeUntilSpawnMs = randomBetween(scheduledSpawnInterval.minMs, scheduledSpawnInterval.maxMs)
  }

  const spawnObstacle = (currentConfig: GameConfig) => {
    obstacles.value.push({
      id: nextObstacleId++,
      x: fieldWidth,
      height: randomBetween(currentConfig.obstacleMinHeight, currentConfig.obstacleMaxHeight),
    })
  }

  const update = (deltaSeconds: number) => {
    const currentConfig = toValue(config)
    score.value += currentConfig.gameSpeed * deltaSeconds

    if (
      scheduledSpawnInterval?.minMs !== currentConfig.obstacleSpawnMinMs ||
      scheduledSpawnInterval.maxMs !== currentConfig.obstacleSpawnMaxMs
    ) {
      scheduleNextObstacle(currentConfig)
    }

    if (playerBottom.value > 0 || verticalVelocity > 0) {
      verticalVelocity -= currentConfig.gravity * deltaSeconds
      playerBottom.value = Math.max(0, playerBottom.value + verticalVelocity * deltaSeconds)

      if (playerBottom.value === 0) verticalVelocity = 0
    }

    for (const obstacle of obstacles.value) {
      obstacle.x -= currentConfig.gameSpeed * deltaSeconds
      if (collidesWithPlayer(obstacle)) {
        finishGame()
        return
      }
    }

    obstacles.value = obstacles.value.filter((obstacle) => obstacle.x + OBSTACLE_WIDTH >= 0)

    timeUntilSpawnMs -= deltaSeconds * 1000
    if (timeUntilSpawnMs <= 0) {
      spawnObstacle(currentConfig)
      scheduleNextObstacle(currentConfig)
    }
  }

  const runFrame = (timestamp: number) => {
    if (status.value !== 'running') return

    const elapsedSeconds = Math.min((timestamp - previousFrameTime) / 1000, MAX_FRAME_DELTA_SECONDS)
    previousFrameTime = timestamp
    update(elapsedSeconds)

    if (status.value === 'running') {
      animationFrameId = requestAnimationFrame(runFrame)
    }
  }

  const clearSession = () => {
    playerBottom.value = 0
    verticalVelocity = 0
    obstacles.value = []
    score.value = 0
    nextObstacleId = 0
    timeUntilSpawnMs = 0
    scheduledSpawnInterval = null
    previousFrameTime = 0
  }

  const start = () => {
    stopLoop()
    clearSession()
    status.value = 'running'
    scheduleNextObstacle(toValue(config))
    previousFrameTime = performance.now()
    animationFrameId = requestAnimationFrame(runFrame)
  }

  const pause = () => {
    if (status.value !== 'running') return

    status.value = 'paused'
    stopLoop()
  }

  const resume = () => {
    if (status.value !== 'paused') return

    status.value = 'running'
    previousFrameTime = performance.now()
    animationFrameId = requestAnimationFrame(runFrame)
  }

  const jump = () => {
    if (status.value !== 'running' || playerBottom.value !== 0) return

    verticalVelocity = toValue(config).jumpForce
  }

  const handleKeydown = (event: KeyboardEvent) => {
    if (event.code !== 'Space' || status.value !== 'running') return

    const target = event.target
    if (
      target instanceof Element &&
      target.closest(
        'input, textarea, select, button, a, [contenteditable="true"], [role="button"]',
      )
    ) {
      return
    }

    event.preventDefault()
    if (!event.repeat) jump()
  }

  const setFieldWidth = (width: number) => {
    if (width > 0) fieldWidth = width
  }

  const reset = () => {
    stopLoop()
    clearSession()
    status.value = 'idle'
    bestScore.value = 0
  }

  onMounted(() => window.addEventListener('keydown', handleKeydown))
  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeydown)
    reset()
  })

  return {
    status: readonly(status),
    playerBottom: readonly(playerBottom),
    obstacles: readonly(obstacles),
    score: readonly(score),
    bestScore: readonly(bestScore),
    start,
    pause,
    resume,
    jump,
    setFieldWidth,
  }
}

export const GAME_DIMENSIONS = {
  playerX: PLAYER_X,
  playerSize: PLAYER_SIZE,
  obstacleWidth: OBSTACLE_WIDTH,
} as const
