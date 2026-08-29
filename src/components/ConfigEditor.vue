<script setup lang="ts">
import { reactive, ref, watch } from "vue";

import {
  CONFIG_LIMITS,
  DEFAULT_CONFIG,
  parseConfigJson,
  validateConfig,
  type ConfigValidationError,
  type ConfigValidationErrorCode,
  type GameConfig,
} from "@/config";

interface FieldDefinition {
  key: keyof GameConfig;
  label: string;
  unit: string;
}

interface FieldGroup {
  title: string;
  description: string;
  fields: FieldDefinition[];
  errorCode?: ConfigValidationErrorCode;
}

const props = defineProps<{
  modelValue: GameConfig;
}>();

const emit = defineEmits<{
  "update:modelValue": [config: GameConfig];
}>();

const groups: FieldGroup[] = [
  {
    title: "Темп игры",
    description: "Скорость мира и физика прыжка применяются к активному забегу сразу.",
    fields: [
      { key: "gameSpeed", label: "Game Speed", unit: "px/s" },
      { key: "gravity", label: "Gravity", unit: "px/s²" },
      { key: "jumpForce", label: "Jump Force", unit: "px/s" },
    ],
  },
  {
    title: "Obstacle Spawn Interval",
    description: "После изменения следующий интервал рассчитывается заново.",
    errorCode: "invalid-spawn-interval",
    fields: [
      { key: "obstacleSpawnMinMs", label: "Минимальный интервал", unit: "ms" },
      { key: "obstacleSpawnMaxMs", label: "Максимальный интервал", unit: "ms" },
    ],
  },
  {
    title: "Obstacle Height Range",
    description: "Новые препятствия получают случайную высоту внутри диапазона.",
    errorCode: "invalid-height-range",
    fields: [
      { key: "obstacleMinHeight", label: "Минимальная высота", unit: "px" },
      { key: "obstacleMaxHeight", label: "Максимальная высота", unit: "px" },
    ],
  },
];

const toDraft = (config: GameConfig) =>
  Object.fromEntries(
    (Object.keys(DEFAULT_CONFIG) as (keyof GameConfig)[]).map((key) => [key, String(config[key])]),
  ) as Record<keyof GameConfig, string>;

const draft = reactive(toDraft(props.modelValue));
const errors = ref<ConfigValidationError[]>([]);
const importErrors = ref<string[]>([]);
const importMessage = ref("");

const syncDraft = (config: GameConfig) => {
  for (const key of Object.keys(DEFAULT_CONFIG) as (keyof GameConfig)[]) {
    draft[key] = String(config[key]);
  }
};

watch(
  () => props.modelValue,
  (config) => syncDraft(config),
);

const fieldError = (key: keyof GameConfig) =>
  errors.value.find((error) => error.code === "invalid-field" && error.fields.includes(key));

const fieldDescriptionIds = (key: keyof GameConfig) =>
  fieldError(key) ? `${key}-range ${key}-error` : `${key}-range`;

const groupError = (group: FieldGroup) =>
  group.errorCode ? errors.value.find((error) => error.code === group.errorCode) : undefined;

const applyDraft = () => {
  const candidate = Object.fromEntries(
    (Object.keys(DEFAULT_CONFIG) as (keyof GameConfig)[]).map((key) => [
      key,
      draft[key].trim() === "" ? Number.NaN : Number(draft[key]),
    ]),
  );
  const result = validateConfig(candidate);

  if (!result.success) {
    errors.value = result.errors;
    return;
  }

  errors.value = [];
  emit("update:modelValue", result.config);
};

const updateField = (key: keyof GameConfig, event: Event) => {
  draft[key] = (event.target as HTMLInputElement).value;
  importErrors.value = [];
  importMessage.value = "";
  applyDraft();
};

const restoreDefaults = () => {
  const defaultConfig = { ...DEFAULT_CONFIG };
  syncDraft(defaultConfig);
  errors.value = [];
  importErrors.value = [];
  importMessage.value = "";
  emit("update:modelValue", defaultConfig);
};

const exportConfig = () => {
  const contents = JSON.stringify(props.modelValue, null, 2);
  const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
  const link = document.createElement("a");

  link.href = url;
  link.download = "game-configuration.json";
  link.click();
  URL.revokeObjectURL(url);
  importErrors.value = [];
  importMessage.value = "Game Configuration экспортирована";
};

const importConfig = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];

  importErrors.value = [];
  importMessage.value = "";

  if (!file) return;

  try {
    const result = parseConfigJson(await file.text());

    if (!result.success) {
      importErrors.value = result.errors.map((error) => error.message);
      return;
    }

    syncDraft(result.config);
    errors.value = [];
    emit("update:modelValue", result.config);
    importMessage.value = `Файл «${file.name}» применён`;
  } catch {
    importErrors.value = ["Не удалось прочитать выбранный файл"];
  } finally {
    input.value = "";
  }
};
</script>

<template>
  <section
    class="rounded-[28px] border border-[rgba(139,157,199,0.18)] bg-[rgba(13,25,46,0.82)] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.2)] backdrop-blur-[18px]"
    aria-labelledby="config-heading"
  >
    <header class="mb-6 flex items-start justify-between gap-3.5">
      <div>
        <p class="mb-2.5 text-[0.72rem] font-extrabold tracking-[0.18em] text-[#70e6c1] uppercase">
          Live controls
        </p>
        <h2 id="config-heading" class="text-[1.55rem] tracking-[-0.04em]">Game Configuration</h2>
      </div>
      <span
        class="whitespace-nowrap rounded-full px-[9px] py-1.5 text-[0.68rem] font-extrabold"
        :class="
          errors.length
            ? 'bg-[rgba(255,107,122,0.1)] text-[#ff8b96]'
            : 'bg-[rgba(112,230,193,0.09)] text-[#70e6c1]'
        "
        role="status"
        aria-live="polite"
      >
        {{ errors.length ? "Есть ошибки" : "Применено" }}
      </span>
    </header>

    <div
      v-for="(group, groupIndex) in groups"
      :key="group.title"
      class="border-t border-[rgba(148,166,205,0.12)] py-5"
    >
      <div class="mb-3.5">
        <h3 class="mb-[5px] text-sm text-[#dbe5f8]">{{ group.title }}</h3>
        <p class="text-xs leading-6 text-[#7f90ad]">{{ group.description }}</p>
      </div>

      <div
        class="grid gap-3 max-[430px]:grid-cols-1 items-start"
        :class="groupIndex === 0 ? 'grid-cols-3' : 'grid-cols-2'"
      >
        <label v-for="field in group.fields" :key="field.key" class="grid min-w-0 gap-1.5">
          <span
            class="overflow-hidden text-[0.72rem] font-bold text-ellipsis whitespace-nowrap text-[#9dacbf]"
          >
            {{ field.label }}
          </span>
          <span
            class="flex items-center rounded-[10px] border bg-[rgba(5,12,25,0.42)] transition-[border-color,box-shadow] duration-150 focus-within:border-[#788cff] focus-within:shadow-[0_0_0_3px_rgba(120,140,255,0.16)] motion-reduce:transition-none"
            :class="fieldError(field.key) ? 'border-[#ff6b7a]' : 'border-[rgba(151,173,214,0.2)]'"
          >
            <input
              :value="draft[field.key]"
              type="number"
              :min="CONFIG_LIMITS[field.key][0]"
              :max="CONFIG_LIMITS[field.key][1]"
              step="1"
              :aria-invalid="Boolean(fieldError(field.key))"
              :aria-describedby="fieldDescriptionIds(field.key)"
              class="w-full min-w-0 appearance-none border-0 bg-transparent py-2.5 pr-1 pl-2.5 font-mono text-[0.84rem] font-bold text-[#e9f0ff] outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              @input="updateField(field.key, $event)"
            />
            <span class="px-[9px] pl-1 text-[0.68rem] whitespace-nowrap text-[#6f819f]">
              {{ field.unit }}
            </span>
          </span>
          <small :id="`${field.key}-range`" class="text-[0.65rem] text-[#5f718f]">
            {{ CONFIG_LIMITS[field.key][0] }}–{{ CONFIG_LIMITS[field.key][1] }}
          </small>
          <span
            v-if="fieldError(field.key)"
            :id="`${field.key}-error`"
            class="text-[0.68rem] leading-[1.4] text-[#ff8b96]"
            role="alert"
          >
            {{ fieldError(field.key)?.message }}
          </span>
        </label>
      </div>

      <p
        v-if="groupError(group)"
        class="mt-2.5 text-[0.68rem] leading-[1.4] text-[#ff8b96]"
        role="alert"
      >
        {{ groupError(group)?.message }}
      </p>
    </div>

    <div class="grid gap-3 border-t border-[rgba(148,166,205,0.12)] pt-[18px]">
      <p class="text-xs leading-6 text-[#7f90ad]">
        Корректные изменения применяются без перезагрузки страницы.
      </p>
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          class="min-h-[42px] cursor-pointer rounded-[10px] border border-[rgba(151,173,214,0.18)] bg-[rgba(5,12,25,0.35)] px-3.5 py-2.5 font-extrabold text-[#bcc9de] transition-colors duration-150 hover:border-[rgba(151,173,214,0.36)] hover:text-white focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#70e6c1] motion-reduce:transition-none"
          @click="exportConfig"
        >
          Экспорт JSON
        </button>
        <label
          class="grid min-h-[42px] cursor-pointer place-items-center rounded-[10px] border border-[rgba(151,173,214,0.18)] bg-[rgba(5,12,25,0.35)] px-3.5 py-2.5 text-center font-extrabold text-[#bcc9de] transition-colors duration-150 hover:border-[rgba(151,173,214,0.36)] hover:text-white focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-[#70e6c1] motion-reduce:transition-none"
        >
          Импорт JSON
          <input
            class="sr-only"
            type="file"
            accept="application/json,.json"
            @change="importConfig"
          />
        </label>
      </div>
      <button
        type="button"
        class="cursor-pointer rounded-[10px] border border-transparent bg-transparent p-1.5 text-[0.72rem] font-extrabold text-[#7f90ad] transition-colors duration-150 hover:text-[#dbe5f8] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#70e6c1] motion-reduce:transition-none"
        @click="restoreDefaults"
      >
        Восстановить Default Configuration
      </button>

      <p v-if="importMessage" class="text-xs leading-6 text-[#70e6c1]" role="status">
        {{ importMessage }}
      </p>
      <div
        v-if="importErrors.length"
        class="rounded-[10px] border border-[rgba(255,107,122,0.24)] bg-[rgba(255,107,122,0.07)] p-3 text-[0.72rem] leading-[1.45] text-[#ff9ca5]"
        role="alert"
      >
        <strong class="mb-[5px] block">Конфигурация не импортирована</strong>
        <ul class="list-disc pl-[18px]">
          <li v-for="error in importErrors" :key="error">{{ error }}</li>
        </ul>
      </div>
    </div>
  </section>
</template>
