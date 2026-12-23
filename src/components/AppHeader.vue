<script setup lang="ts">
import {
  AlertTriangle,
  Boxes,
  PackageX,
  RefreshCw,
  Sparkles,
  Wrench,
} from 'lucide-vue-next'

defineProps<{
  totalParts: number
  lowStockCount: number
  outOfStockCount: number
  loading: boolean
}>()

defineEmits<{
  refresh: []
  openChat: []
}>()
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
    <div class="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
      <div class="flex items-center gap-3">
        <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
          <Wrench class="h-5 w-5" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-lg font-semibold tracking-tight text-slate-900">
              ApexRepuestos
            </h1>
            <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Supabase Live
            </span>
          </div>
          <p class="text-xs text-slate-500">
            Mostrador técnico · Catálogo OEM y control de inventario
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 sm:gap-2.5">
        <div class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
          <Boxes class="h-3.5 w-3.5 text-slate-500" />
          <span class="text-slate-500">SKUs:</span>
          <span class="font-mono font-semibold text-slate-900">{{ totalParts }}</span>
        </div>

        <div class="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs">
          <AlertTriangle class="h-3.5 w-3.5 text-amber-600" />
          <span class="text-amber-800">Stock bajo:</span>
          <span class="font-mono font-semibold text-amber-900">{{ lowStockCount }}</span>
        </div>

        <div class="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs">
          <PackageX class="h-3.5 w-3.5 text-rose-600" />
          <span class="text-rose-800">Agotados:</span>
          <span class="font-mono font-semibold text-rose-900">{{ outOfStockCount }}</span>
        </div>

        <button
          type="button"
          :disabled="loading"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          title="Sincronizar catálogo desde Supabase"
          @click="$emit('refresh')"
        >
          <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': loading }" />
          <span>Sincronizar</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-slate-800"
          @click="$emit('openChat')"
        >
          <Sparkles class="h-3.5 w-3.5 text-amber-300" />
          <span>Asistente IA</span>
        </button>
      </div>
    </div>
  </header>
</template>