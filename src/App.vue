<script setup lang="ts">
import { ref } from "vue";

import ConfigEditor from "@/components/ConfigEditor.vue";
import GameField from "@/components/GameField.vue";
import { DEFAULT_CONFIG, type GameConfig } from "@/config";

const activeConfig = ref<GameConfig>(DEFAULT_CONFIG);
</script>

<template>
  <div
    class="min-h-screen min-w-80 overflow-x-hidden bg-[#07101f] bg-[radial-gradient(circle_at_80%_10%,rgba(80,104,255,0.16),transparent_28rem),radial-gradient(circle_at_10%_70%,rgba(20,220,176,0.09),transparent_24rem)] text-[#e9f0ff] antialiased"
  >
    <main
      class="mx-auto w-[min(1440px,calc(100%-40px))] py-18 max-[620px]:w-[min(1080px,calc(100%-24px))] max-[620px]:py-9"
    >
      <div class="mb-9 max-w-170">
        <p class="mb-2.5 text-[0.72rem] font-extrabold tracking-[0.18em] text-[#70e6c1] uppercase">
          Game mechanics laboratory
        </p>
        <h1 class="mb-3.5 text-[clamp(2.8rem,7vw,5.8rem)] leading-[0.9] tracking-[-0.07em]">
          Runner <span class="text-[#788cff]">configurator</span>
        </h1>
        <p class="max-w-142.5 text-[1.02rem] leading-[1.65] text-[#98a8c5]">
          Меняйте Game Configuration в реальном времени, запускайте забег и делитесь JSON-файлом.
        </p>
      </div>

      <div
        class="grid grid-cols-[minmax(0,1.65fr)_minmax(340px,0.85fr)] items-start gap-5 max-[1020px]:grid-cols-1"
      >
        <GameField :config="activeConfig" />
        <ConfigEditor v-model="activeConfig" />
      </div>
    </main>
  </div>
</template>
