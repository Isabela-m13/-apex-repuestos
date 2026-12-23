# ApexRepuestos · Catálogo Técnico con Asistente IA

Aplicación web tipo mostrador técnico para gestión de catálogo de repuestos automotrices, control de inventario conectado a **Supabase** y asistente conversacional con **Gemini** conectado en tiempo real al stock de la base de datos.

## Stack Tecnológico

- **Frontend:** Vue 3 (Composition API + `<script setup>`) + TypeScript + Tailwind CSS v4
- **Base de datos:** Supabase (PostgreSQL + RLS + función RPC atómica)
- **Asistente IA:** Google Gemini API (`@google/genai` · modelo `gemini-3.5-flash-lite`)
- **Backend Serverless & Despliegue:** Vercel Serverless Functions (`/api/chat.ts`) + GitHub

## Decisiones Técnicas Destacadas

1. **Protección de API Key en servidor (`/api/chat.ts`):**
   La llave `GEMINI_API_KEY` nunca se expone al navegador (`VITE_*`). Las consultas del chatbot se procesan mediante la Vercel Function `POST /api/chat`.
2. **Contexto vivo desde Supabase:**
   Cada petición a `/api/chat` consulta el estado actual de la tabla `parts` en Supabase antes de llamar a Gemini. Si se registra una salida de stock en la interfaz, el asistente refleja el cambio de inmediato.
3. **Integridad de inventario con RPC (`adjust_part_stock`):**
   La tabla `parts` tiene Row Level Security (RLS) con lectura pública (`GRANT SELECT` para `anon`) y sin `UPDATE` directo desde el cliente. Los ajustes de stock pasan por la función RPC atómica `adjust_part_stock`, evitando valores negativos.

## Configuración Local

1. Clonar el repositorio e instalar dependencias:
   ```bash
   npm install