<script setup lang="ts">
import { ref } from 'vue'

import ConfigEditor from '@/components/ConfigEditor.vue'
import GameField from '@/components/GameField.vue'
import { DEFAULT_CONFIG, type GameConfig } from '@/config'

const activeConfig = ref<GameConfig>({ ...DEFAULT_CONFIG })
</script>

<template>
  <main>
    <div class="page-heading">
      <p class="eyebrow">Game mechanics laboratory</p>
      <h1>Runner <span>configurator</span></h1>
      <p>Меняйте Game Configuration в реальном времени, запускайте забег и делитесь JSON-файлом.</p>
    </div>

    <div class="workspace">
      <GameField :config="activeConfig" />
      <ConfigEditor v-model="activeConfig" />
    </div>
  </main>
</template>
