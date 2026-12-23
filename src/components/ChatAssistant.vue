<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { Bot, Loader2, Send, Sparkles, Trash2, X } from 'lucide-vue-next'
import { QUICK_PROMPTS } from '../composables/useChat'
import type { ChatMessage } from '../types/part'

const props = defineProps<{
  isOpen: boolean
  isSending: boolean
  chatError: string | null
  messages: ChatMessage[]
}>()

const emit = defineEmits<{
  close: []
  send: [text: string]
  clear: []
}>()

const draft = ref('')
const scrollContainer = ref<HTMLElement | null>(null)

interface TextSegment {
  text: string
  bold: boolean
}

interface ParsedLine {
  isBullet: boolean
  isEmpty: boolean
  segments: TextSegment[]
}

function parseLines(content: string): ParsedLine[] {
  return content.split('\n').map((rawLine) => {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      return { isBullet: false, isEmpty: true, segments: [] }
    }

    const isBullet = /^[-*•]\s+/.test(trimmed)
    const cleanLine = isBullet ? trimmed.replace(/^[-*•]\s+/, '') : trimmed

    const segments: TextSegment[] = cleanLine
      .split(/(\*\*[^*]+\*\*)/g)
      .filter(Boolean)
      .map((part) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return { text: part.slice(2, -2), bold: true }
        }
        return { text: part, bold: false }
      })

    return { isBullet, isEmpty: false, segments }
  })
}

function handleSubmit() {
  if (!draft.value.trim() || props.isSending) return
  emit('send', draft.value)
  draft.value = ''
}

watch(
  () => [props.messages.length, props.isOpen, props.isSending],
  async () => {
    await nextTick()
    if (scrollContainer.value) {
      scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight
    }
  }
)
</script>

<template>
  <div v-if="isOpen" class="fixed inset-0 z-40 flex justify-end">
    <div
      class="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
      @click="$emit('close')"
    />

    <aside class="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
      <!-- Cabecera del chat -->
      <div class="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3.5 text-white">
        <div class="flex items-center gap-2.5">
          <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
            <Bot class="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <div class="flex items-center gap-1.5">
              <h2 class="text-sm font-semibold">Asistente de Catálogo</h2>
              <Sparkles class="h-3.5 w-3.5 text-amber-300" />
            </div>
            <p class="text-[11px] text-slate-300">
              Gemini · Conectado al stock real de Supabase
            </p>
          </div>
        </div>

        <div class="flex items-center gap-1">
          <button
            type="button"
            class="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            title="Reiniciar conversación"
            @click="$emit('clear')"
          >
            <Trash2 class="h-4 w-4" />
          </button>
          <button
            type="button"
            class="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Cerrar asistente"
            @click="$emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>

      <!-- Sugerencias rápidas -->
      <div class="border-b border-slate-100 bg-slate-50 px-4 py-2.5">
        <p class="mb-2 text-[11px] font-medium text-slate-500">
          Consultas rápidas:
        </p>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="prompt in QUICK_PROMPTS"
            :key="prompt"
            type="button"
            :disabled="isSending"
            class="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-left text-[11px] text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50"
            @click="$emit('send', prompt)"
          >
            {{ prompt }}
          </button>
        </div>
      </div>

      <!-- Historial de mensajes -->
      <div
        ref="scrollContainer"
        class="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-4"
      >
        <div
          v-for="msg in messages"
          :key="msg.id"
          class="flex flex-col"
          :class="msg.role === 'user' ? 'items-end' : 'items-start'"
        >
          <div
            class="max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs"
            :class="
              msg.role === 'user'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            "
          >
            <template v-if="msg.role === 'user'">
              {{ msg.content }}
            </template>

            <div v-else class="space-y-1">
              <template
                v-for="(line, lineIdx) in parseLines(msg.content)"
                :key="lineIdx"
              >
                <div v-if="line.isEmpty" class="h-1" />
                <div
                  v-else
                  :class="line.isBullet ? 'flex items-start gap-2 pl-1' : ''"
                >
                  <span
                    v-if="line.isBullet"
                    class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"
                  />
                  <p>
                    <template
                      v-for="(seg, segIdx) in line.segments"
                      :key="segIdx"
                    >
                      <strong
                        v-if="seg.bold"
                        class="font-semibold text-slate-900"
                      >
                        {{ seg.text }}
                      </strong>
                      <span v-else>{{ seg.text }}</span>
                    </template>
                  </p>
                </div>
              </template>
            </div>
          </div>

          <span
            v-if="msg.timestamp"
            class="mt-1 px-1 font-mono text-[10px] text-slate-400"
          >
            {{ msg.timestamp }}
          </span>
        </div>

        <div v-if="isSending" class="flex items-start">
          <div class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-500 shadow-xs">
            <Loader2 class="h-3.5 w-3.5 animate-spin text-slate-700" />
            <span>Consultando inventario y Gemini...</span>
          </div>
        </div>

        <div
          v-if="chatError"
          class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
        >
          {{ chatError }}
        </div>
      </div>

      <!-- Formulario de entrada -->
      <form
        class="border-t border-slate-200 bg-white p-3"
        @submit.prevent="handleSubmit"
      >
        <div class="flex items-center gap-2">
          <input
            v-model="draft"
            type="text"
            :disabled="isSending"
            placeholder="Pregunta por un SKU, precio o disponibilidad..."
            class="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            :disabled="!draft.trim() || isSending"
            class="inline-flex items-center justify-center rounded-lg bg-slate-900 p-2 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            aria-label="Enviar pregunta"
          >
            <Send class="h-4 w-4" />
          </button>
        </div>
      </form>
    </aside>
  </div>
</template>