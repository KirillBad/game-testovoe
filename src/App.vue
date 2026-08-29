<script setup lang="ts">
import GameField from '@/components/GameField.vue'
import { DEFAULT_CONFIG } from '@/config'
</script>

<template>
  <main>
    <div class="page-heading">
      <p class="eyebrow">Game mechanics laboratory</p>
      <h1>Runner <span>configurator</span></h1>
      <p>Проверьте базовую механику забега. Параметры берутся из Default Configuration.</p>
    </div>

    <GameField :config="DEFAULT_CONFIG" />
  </main>
</template>
