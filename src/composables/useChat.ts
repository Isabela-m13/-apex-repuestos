import { ref } from 'vue'
import type { ChatMessage } from '../types/part'

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Hola, soy el asistente de mostrador de ApexRepuestos. Pregúntame por referencias (SKU), precios, compatibilidad vehicular o stock disponible en tiempo real.',
  timestamp: '',
}

export const QUICK_PROMPTS = [
  '¿Qué filtros hay disponibles y cuánto cuestan?',
  '¿Qué repuestos tienen stock bajo o agotado?',
  '¿Tienen pastillas de freno para Mazda 3?',
] as const

export function useChat() {
  const isOpen = ref(false)
  const isSending = ref(false)
  const chatError = ref<string | null>(null)
  const messages = ref<ChatMessage[]>([{ ...INITIAL_MESSAGE }])

  function createId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  }

  function formatTime() {
    return new Date().toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function clearChat() {
    chatError.value = null
    messages.value = [{ ...INITIAL_MESSAGE }]
  }

  async function sendMessage(rawText: string) {
    const text = rawText.trim()
    if (!text || isSending.value) return

    chatError.value = null

    const userMessage: ChatMessage = {
      id: createId(),
      role: 'user',
      content: text,
      timestamp: formatTime(),
    }

    messages.value = [...messages.value, userMessage]
    isSending.value = true

    try {
      const payloadMessages = messages.value
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({
          role: m.role,
          content: m.content,
        }))

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: payloadMessages }),
      })

      const data = (await response.json()) as { reply?: string; error?: string }

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo obtener respuesta de Gemini.')
      }

      messages.value = [
        ...messages.value,
        {
          id: createId(),
          role: 'assistant',
          content: data.reply || 'Sin respuesta disponible.',
          timestamp: formatTime(),
        },
      ]
    } catch (err) {
      chatError.value =
        err instanceof Error ? err.message : 'Error de conexión con el asistente.'
    } finally {
      isSending.value = false
    }
  }

  return {
    isOpen,
    isSending,
    chatError,
    messages,
    sendMessage,
    clearChat,
  }
}