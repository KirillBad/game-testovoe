export interface GameConfig {
  gameSpeed: number
  gravity: number
  jumpForce: number
  obstacleSpawnMinMs: number
  obstacleSpawnMaxMs: number
  obstacleMinHeight: number
  obstacleMaxHeight: number
}

export const DEFAULT_CONFIG: Readonly<GameConfig> = Object.freeze({
  gameSpeed: 320,
  gravity: 1800,
  jumpForce: 700,
  obstacleSpawnMinMs: 900,
  obstacleSpawnMaxMs: 1800,
  obstacleMinHeight: 30,
  obstacleMaxHeight: 80,
})

export const CONFIG_LIMITS = {
  gameSpeed: [100, 1000],
  gravity: [500, 4000],
  jumpForce: [200, 1500],
  obstacleSpawnMinMs: [300, 5000],
  obstacleSpawnMaxMs: [300, 5000],
  obstacleMinHeight: [10, 150],
  obstacleMaxHeight: [10, 150],
} as const satisfies Record<keyof GameConfig, readonly [number, number]>

export type ConfigValidationErrorCode =
  | 'invalid-root'
  | 'invalid-field'
  | 'invalid-spawn-interval'
  | 'invalid-height-range'
  | 'invalid-json'

export interface ConfigValidationError {
  code: ConfigValidationErrorCode
  fields: (keyof GameConfig)[]
  message: string
}

export type ConfigValidationResult =
  | { success: true; config: GameConfig }
  | { success: false; errors: ConfigValidationError[] }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function validateConfig(input: unknown): ConfigValidationResult {
  if (!isRecord(input)) {
    return {
      success: false,
      errors: [{ code: 'invalid-root', fields: [], message: 'Корень JSON должен быть объектом' }],
    }
  }

  const config: GameConfig = { ...DEFAULT_CONFIG }
  const errors: ConfigValidationError[] = []

  for (const key of Object.keys(DEFAULT_CONFIG) as (keyof GameConfig)[]) {
    const value = input[key]

    if (value === undefined) continue

    const [min, max] = CONFIG_LIMITS[key]
    if (typeof value !== 'number' || !isFinite(value) || value < min || value > max) {
      errors.push({
        code: 'invalid-field',
        fields: [key],
        message: `${key}: ожидается число от ${min} до ${max}`,
      })
      continue
    }

    config[key] = value
  }

  if (config.obstacleSpawnMinMs > config.obstacleSpawnMaxMs) {
    errors.push({
      code: 'invalid-spawn-interval',
      fields: ['obstacleSpawnMinMs', 'obstacleSpawnMaxMs'],
      message: 'obstacleSpawnMinMs не может быть больше obstacleSpawnMaxMs',
    })
  }

  if (config.obstacleMinHeight > config.obstacleMaxHeight) {
    errors.push({
      code: 'invalid-height-range',
      fields: ['obstacleMinHeight', 'obstacleMaxHeight'],
      message: 'obstacleMinHeight не может быть больше obstacleMaxHeight',
    })
  }

  return errors.length ? { success: false, errors } : { success: true, config }
}

export function parseConfigJson(json: string): ConfigValidationResult {
  try {
    return validateConfig(JSON.parse(json) as unknown)
  } catch {
    return {
      success: false,
      errors: [{ code: 'invalid-json', fields: [], message: 'Файл содержит некорректный JSON' }],
    }
  }
}
