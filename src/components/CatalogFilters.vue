<script setup lang="ts">
import { Search, X } from 'lucide-vue-next'
import type { PartCategory } from '../types/part'

defineProps<{
  searchQuery: string
  selectedCategory: PartCategory | 'Todas'
  categories: readonly (PartCategory | 'Todas')[]
  categoryCounts: Record<string, number>
  totalFiltered: number
  totalAll: number
}>()

defineEmits<{
  'update:searchQuery': [value: string]
  'update:selectedCategory': [value: PartCategory | 'Todas']
}>()
</script>

<template>
  <section class="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
    <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div class="relative flex-1">
        <Search class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          :value="searchQuery"
          type="text"
          placeholder="Buscar por nombre, SKU (ej. FRN-BRM-402), marca o vehículo..."
          class="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
          @input="$emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
          aria-label="Limpiar búsqueda"
          @click="$emit('update:searchQuery', '')"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <p class="shrink-0 text-xs text-slate-500">
        Mostrando
        <span class="font-mono font-semibold text-slate-900">{{ totalFiltered }}</span>
        de
        <span class="font-mono font-semibold text-slate-900">{{ totalAll }}</span>
        repuestos
      </p>
    </div>

    <div class="flex flex-wrap gap-2">
      <button
        v-for="category in categories"
        :key="category"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition"
        :class="
          selectedCategory === category
            ? 'border-slate-900 bg-slate-900 text-white'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
        "
        @click="$emit('update:selectedCategory', category)"
      >
        <span>{{ category }}</span>
        <span
          class="rounded px-1.5 py-0.5 font-mono text-[11px]"
          :class="
            selectedCategory === category
              ? 'bg-white/15 text-white'
              : 'bg-white text-slate-500'
          "
        >
          {{ categoryCounts[category] ?? 0 }}
        </span>
      </button>
    </div>
  </section>
</template>