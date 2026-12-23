<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  AlertTriangle,
  CheckCircle2,
  Cog,
  Disc,
  Filter,
  Gauge,
  Loader2,
  MapPin,
  Minus,
  Plus,
  XCircle,
  Zap,
} from 'lucide-vue-next'
import type { Part, PartCategory, StockStatus } from '../types/part'

const props = defineProps<{
  part: Part
  status: StockStatus
  isUpdating: boolean
}>()

defineEmits<{
  adjustStock: [partId: string, delta: number]
}>()

const categoryIcons: Record<PartCategory, Component> = {
  Frenos: Disc,
  Filtros: Filter,
  'Motor y Encendido': Cog,
  Suspensión: Gauge,
  'Sistema Eléctrico': Zap,
}

const CategoryIcon = computed(() => categoryIcons[props.part.category])

const statusMeta = computed(() => {
  if (props.status === 'out') {
    return {
      label: 'Agotado',
      badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
      stockTextClass: 'text-rose-600',
      icon: XCircle,
    }
  }

  if (props.status === 'low') {
    return {
      label: 'Stock bajo',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
      stockTextClass: 'text-amber-600',
      icon: AlertTriangle,
    }
  }

  return {
    label: 'Disponible',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    stockTextClass: 'text-slate-900',
    icon: CheckCircle2,
  }
})
</script>

<template>
  <article
    class="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
  >
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            <component :is="CategoryIcon" class="h-3.5 w-3.5 text-slate-500" />
            {{ part.category }}
          </span>
          <span class="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
            {{ part.sku }}
          </span>
        </div>

        <span
          class="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium"
          :class="statusMeta.badgeClass"
        >
          <component :is="statusMeta.icon" class="h-3 w-3" />
          {{ statusMeta.label }}
        </span>
      </div>

      <div>
        <h2 class="text-sm font-semibold leading-snug text-slate-900">
          {{ part.name }}
        </h2>
        <p class="mt-1 text-xs text-slate-600">
          <span class="font-medium text-slate-800">{{ part.brand }}</span>
          · {{ part.compatibility }}
        </p>
      </div>

      <div class="flex items-center gap-1.5 text-[11px] text-slate-500">
        <MapPin class="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>{{ part.location }}</span>
      </div>
    </div>

    <div class="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-3.5">
      <div class="flex items-baseline gap-4">
        <div>
          <span class="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Precio
          </span>
          <span class="font-mono text-base font-semibold tabular-nums text-slate-900">
            ${{ part.price.toFixed(2) }}
          </span>
        </div>

        <div>
          <span class="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Stock (mín. {{ part.min_stock }})
          </span>
          <span
            class="font-mono text-base font-semibold tabular-nums"
            :class="statusMeta.stockTextClass"
          >
            {{ part.stock }} <span class="text-xs font-normal text-slate-500">und.</span>
          </span>
        </div>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          :disabled="part.stock === 0 || isUpdating"
          class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
          title="Simular salida de 1 unidad"
          @click="$emit('adjustStock', part.id, -1)"
        >
          <Loader2 v-if="isUpdating" class="h-3.5 w-3.5 animate-spin" />
          <Minus v-else class="h-3.5 w-3.5" />
          <span>Salida</span>
        </button>

        <button
          type="button"
          :disabled="isUpdating"
          class="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          title="Registrar ingreso (+1 unidad)"
          aria-label="Aumentar stock en 1"
          @click="$emit('adjustStock', part.id, 1)"
        >
          <Plus class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  </article>
</template>