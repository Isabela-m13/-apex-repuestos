import { computed, ref } from 'vue'
import { supabase } from '../lib/supabase'
import type { Part, PartCategory, StockStatus } from '../types/part'

const CATEGORIES: readonly (PartCategory | 'Todas')[] = [
  'Todas',
  'Frenos',
  'Filtros',
  'Motor y Encendido',
  'Suspensión',
  'Sistema Eléctrico',
]

export function useParts() {
  const parts = ref<Part[]>([])
  const loading = ref(true)
  const error = ref<string | null>(null)
  const searchQuery = ref('')
  const selectedCategory = ref<PartCategory | 'Todas'>('Todas')
  const updatingMap = ref<Record<string, boolean>>({})
  const feedbackMessage = ref<string | null>(null)
  let feedbackTimer: ReturnType<typeof setTimeout> | null = null

  function showFeedback(message: string) {
    feedbackMessage.value = message
    if (feedbackTimer) clearTimeout(feedbackTimer)
    feedbackTimer = setTimeout(() => {
      feedbackMessage.value = null
    }, 3500)
  }

  function getStockStatus(part: Part): StockStatus {
    if (part.stock === 0) return 'out'
    if (part.stock <= part.min_stock) return 'low'
    return 'available'
  }

  async function fetchParts() {
    loading.value = true
    error.value = null

    try {
      const { data, error: dbError } = await supabase
        .from('parts')
        .select('*')
        .order('category', { ascending: true })
        .order('sku', { ascending: true })

      if (dbError) throw dbError

      parts.value = (data ?? []).map((row) => ({
        ...row,
        price: Number(row.price),
      })) as Part[]
    } catch (err) {
      error.value =
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el catálogo desde Supabase.'
    } finally {
      loading.value = false
    }
  }

  async function adjustStock(partId: string, delta: number) {
    if (updatingMap.value[partId]) return

    updatingMap.value = { ...updatingMap.value, [partId]: true }
    error.value = null

    try {
      const { data, error: rpcError } = await supabase.rpc('adjust_part_stock', {
        p_part_id: partId,
        p_delta: delta,
      })

      if (rpcError) throw rpcError

      const updatedPart = {
        ...(data as Part),
        price: Number((data as Part).price),
      }

      parts.value = parts.value.map((item) =>
        item.id === partId ? updatedPart : item
      )

      const actionLabel = delta < 0 ? 'Salida registrada' : 'Ingreso registrado'
      const signedDelta = delta > 0 ? `+${delta}` : `${delta}`
      showFeedback(
        `${actionLabel} (${signedDelta} und.) · ${updatedPart.sku} → Stock actual: ${updatedPart.stock}`
      )
    } catch (err) {
      error.value =
        err instanceof Error
          ? err.message
          : 'No fue posible actualizar el stock.'
    } finally {
      const nextMap = { ...updatingMap.value }
      delete nextMap[partId]
      updatingMap.value = nextMap
    }
  }

  const categoryCounts = computed<Record<string, number>>(() => {
    const counts: Record<string, number> = { Todas: parts.value.length }
    for (const part of parts.value) {
      counts[part.category] = (counts[part.category] ?? 0) + 1
    }
    return counts
  })

  const filteredParts = computed(() => {
    const query = searchQuery.value.trim().toLowerCase()

    return parts.value.filter((part) => {
      const matchesCategory =
        selectedCategory.value === 'Todas' ||
        part.category === selectedCategory.value

      if (!matchesCategory) return false
      if (!query) return true

      return (
        part.name.toLowerCase().includes(query) ||
        part.sku.toLowerCase().includes(query) ||
        part.brand.toLowerCase().includes(query) ||
        part.compatibility.toLowerCase().includes(query)
      )
    })
  })

  const stats = computed(() => {
    let lowStock = 0
    let outOfStock = 0

    for (const part of parts.value) {
      const status = getStockStatus(part)
      if (status === 'low') lowStock++
      if (status === 'out') outOfStock++
    }

    return {
      total: parts.value.length,
      lowStock,
      outOfStock,
    }
  })

  return {
    parts,
    categories: CATEGORIES,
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
  }
}