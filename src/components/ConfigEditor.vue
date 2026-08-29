<script setup lang="ts">
import { reactive, ref, watch } from 'vue'

import { CONFIG_LIMITS, DEFAULT_CONFIG, validateConfig, type GameConfig } from '@/config'

interface FieldDefinition {
  key: keyof GameConfig
  label: string
  unit: string
}

interface FieldGroup {
  title: string
  description: string
  fields: FieldDefinition[]
}

const props = defineProps<{
  modelValue: GameConfig
}>()

const emit = defineEmits<{
  'update:modelValue': [config: GameConfig]
}>()

const groups: FieldGroup[] = [
  {
    title: 'Темп игры',
    description: 'Скорость мира и физика прыжка применяются к активному забегу сразу.',
    fields: [
      { key: 'gameSpeed', label: 'Game Speed', unit: 'px/s' },
      { key: 'gravity', label: 'Gravity', unit: 'px/s²' },
      { key: 'jumpForce', label: 'Jump Force', unit: 'px/s' },
    ],
  },
  {
    title: 'Obstacle Spawn Interval',
    description: 'После изменения следующий интервал рассчитывается заново.',
    fields: [
      { key: 'obstacleSpawnMinMs', label: 'Минимальный интервал', unit: 'ms' },
      { key: 'obstacleSpawnMaxMs', label: 'Максимальный интервал', unit: 'ms' },
    ],
  },
  {
    title: 'Obstacle Height Range',
    description: 'Новые препятствия получают случайную высоту внутри диапазона.',
    fields: [
      { key: 'obstacleMinHeight', label: 'Минимальная высота', unit: 'px' },
      { key: 'obstacleMaxHeight', label: 'Максимальная высота', unit: 'px' },
    ],
  },
]

const toDraft = (config: GameConfig) =>
  Object.fromEntries(
    (Object.keys(DEFAULT_CONFIG) as (keyof GameConfig)[]).map((key) => [key, String(config[key])]),
  ) as Record<keyof GameConfig, string>

const draft = reactive(toDraft(props.modelValue))
const errors = ref<string[]>([])

const syncDraft = (config: GameConfig) => {
  for (const key of Object.keys(DEFAULT_CONFIG) as (keyof GameConfig)[]) {
    draft[key] = String(config[key])
  }
}

watch(
  () => props.modelValue,
  (config) => syncDraft(config),
)

const fieldError = (key: keyof GameConfig) =>
  errors.value.find((error) => error.startsWith(`${key}:`))

const groupError = (group: FieldGroup) => {
  if (group.title === 'Obstacle Spawn Interval') {
    return errors.value.find((error) => error.startsWith('obstacleSpawnMinMs не может'))
  }

  if (group.title === 'Obstacle Height Range') {
    return errors.value.find((error) => error.startsWith('obstacleMinHeight не может'))
  }
}

const applyDraft = () => {
  const candidate = Object.fromEntries(
    (Object.keys(DEFAULT_CONFIG) as (keyof GameConfig)[]).map((key) => [
      key,
      draft[key].trim() === '' ? Number.NaN : Number(draft[key]),
    ]),
  )
  const result = validateConfig(candidate)

  if (!result.success) {
    errors.value = result.errors
    return
  }

  errors.value = []
  emit('update:modelValue', result.config)
}

const updateField = (key: keyof GameConfig, event: Event) => {
  draft[key] = (event.target as HTMLInputElement).value
  applyDraft()
}

const restoreDefaults = () => {
  const defaultConfig = { ...DEFAULT_CONFIG }
  syncDraft(defaultConfig)
  errors.value = []
  emit('update:modelValue', defaultConfig)
}
</script>

<template>
  <section class="config-panel" aria-labelledby="config-heading">
    <header class="config-panel__header">
      <div>
        <p class="eyebrow">Live controls</p>
        <h2 id="config-heading">Game Configuration</h2>
      </div>
      <span class="config-panel__state" :class="{ 'config-panel__state--error': errors.length }">
        {{ errors.length ? 'Есть ошибки' : 'Применено' }}
      </span>
    </header>

    <div v-for="group in groups" :key="group.title" class="config-group">
      <div class="config-group__heading">
        <h3>{{ group.title }}</h3>
        <p>{{ group.description }}</p>
      </div>

      <div class="config-group__fields">
        <label v-for="field in group.fields" :key="field.key" class="config-field">
          <span class="config-field__label">{{ field.label }}</span>
          <span class="config-field__control">
            <input
              :value="draft[field.key]"
              type="number"
              :min="CONFIG_LIMITS[field.key][0]"
              :max="CONFIG_LIMITS[field.key][1]"
              step="1"
              :aria-invalid="Boolean(fieldError(field.key))"
              :aria-describedby="`${field.key}-range ${field.key}-error`"
              @input="updateField(field.key, $event)"
            />
            <span>{{ field.unit }}</span>
          </span>
          <small :id="`${field.key}-range`">
            {{ CONFIG_LIMITS[field.key][0] }}–{{ CONFIG_LIMITS[field.key][1] }}
          </small>
          <span v-if="fieldError(field.key)" :id="`${field.key}-error`" class="field-error">
            {{ fieldError(field.key) }}
          </span>
        </label>
      </div>

      <p v-if="groupError(group)" class="group-error" role="alert">{{ groupError(group) }}</p>
    </div>

    <div class="config-panel__footer">
      <p>Корректные изменения применяются без перезагрузки страницы.</p>
      <button type="button" class="button button--secondary" @click="restoreDefaults">
        Восстановить Default Configuration
      </button>
    </div>
  </section>
</template>
