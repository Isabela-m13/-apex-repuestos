<script setup lang="ts">
import { onMounted } from 'vue'
import { AlertCircle, CheckCircle2, MessageSquare } from 'lucide-vue-next'
import AppHeader from './components/AppHeader.vue'
import CatalogFilters from './components/CatalogFilters.vue'
import ChatAssistant from './components/ChatAssistant.vue'
import PartCard from './components/PartCard.vue'
import { useChat } from './composables/useChat'
import { useParts } from './composables/useParts'

const {
  parts,
  categories,
  loading,
  error,
  searchQuery,
  selectedCategory,
  updatingMap,
  feedbackMessage,
  filteredParts,
  categoryCounts,
  stats,
  getStockStatus,
  fetchParts,
  adjustStock,
} = useParts()

const {
  isOpen: isChatOpen,
  isSending,
  chatError,
  messages,
  sendMessage,
  clearChat,
} = useChat()

onMounted(() => {
  fetchParts()
})
</script>

<template>
  <div class="min-h-screen bg-slate-50">
    <AppHeader
      :total-parts="stats.total"
      :low-stock-count="stats.lowStock"
      :out-of-stock-count="stats.outOfStock"
      :loading="loading"
      @refresh="fetchParts"
      @open-chat="isChatOpen = true"
    />

    <main class="mx-auto max-w-7xl space-y-5 px-4 py-6 pb-20 sm:px-6 lg:px-8">
      <CatalogFilters
        v-model:search-query="searchQuery"
        v-model:selected-category="selectedCategory"
        :categories="categories"
        :category-counts="categoryCounts"
        :total-filtered="filteredParts.length"
        :total-all="parts.length"
      />

      <div
        v-if="feedbackMessage"
        class="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
      >
        <CheckCircle2 class="h-4 w-4 shrink-0 text-emerald-600" />
        <span>{{ feedbackMessage }}</span>
      </div>

      <div
        v-if="error"
        class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
      >
        <div class="flex items-center gap-2">
          <AlertCircle class="h-4 w-4 shrink-0 text-rose-600" />
          <span>{{ error }}</span>
        </div>
        <button
          type="button"
          class="rounded-md bg-rose-600 px-3 py-1 font-medium text-white hover:bg-rose-700"
          @click="fetchParts"
        >
          Reintentar
        </button>
      </div>

      <div
        v-if="loading && parts.length === 0"
        class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        <div
          v-for="n in 6"
          :key="n"
          class="h-48 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
        />
      </div>

      <div
        v-else-if="filteredParts.length === 0"
        class="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"
      >
        <p class="text-sm font-medium text-slate-900">
          No hay repuestos que coincidan con tu búsqueda.
        </p>
        <p class="mt-1 text-xs text-slate-500">
          Prueba limpiando el filtro de categoría o buscando otro SKU o vehículo.
        </p>
      </div>

      <div
        v-else
        class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        <PartCard
          v-for="part in filteredParts"
          :key="part.id"
          :part="part"
          :status="getStockStatus(part)"
          :is-updating="Boolean(updatingMap[part.id])"
          @adjust-stock="adjustStock"
        />
      </div>
    </main>

    <button
      v-if="!isChatOpen"
      type="button"
      class="fixed right-5 bottom-5 z-30 inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg transition hover:bg-slate-800"
      @click="isChatOpen = true"
    >
      <MessageSquare class="h-4 w-4 text-emerald-400" />
      <span>Consultar repuestos</span>
    </button>

    <ChatAssistant
      :is-open="isChatOpen"
      :is-sending="isSending"
      :chat-error="chatError"
      :messages="messages"
      @close="isChatOpen = false"
      @send="sendMessage"
      @clear="clearChat"
    />
  </div>
</template>