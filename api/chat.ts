import { GoogleGenAI } from '@google/genai'
import { createClient } from '@supabase/supabase-js'

interface IncomingMessage {
  role: 'user' | 'assistant'
  content: string
}

interface PartRow {
  sku: string
  name: string
  category: string
  brand: string
  compatibility: string
  price: number | string
  stock: number
  min_stock: number
  location: string
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function POST(request: Request): Promise<Response> {
  const geminiApiKey = process.env.GEMINI_API_KEY
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const supabaseKey =
    process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY

  if (!geminiApiKey) {
    return jsonResponse(
      { error: 'Falta configurar GEMINI_API_KEY en el servidor.' },
      500
    )
  }

  if (!supabaseUrl || !supabaseKey) {
    return jsonResponse(
      { error: 'Faltan variables de Supabase en el servidor.' },
      500
    )
  }

  let body: { messages?: IncomingMessage[] }
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Cuerpo JSON inválido.' }, 400)
  }

  const messages = Array.isArray(body.messages) ? body.messages : []
  const sanitized = messages
    .filter(
      (m): m is IncomingMessage =>
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-8)

  if (sanitized.length === 0) {
    return jsonResponse({ error: 'Debes enviar al menos un mensaje.' }, 400)
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey)
    const { data: parts, error: dbError } = await supabase
      .from('parts')
      .select(
        'sku, name, category, brand, compatibility, price, stock, min_stock, location'
      )
      .order('category', { ascending: true })
      .order('sku', { ascending: true })

    if (dbError) {
      throw new Error(`Error consultando Supabase: ${dbError.message}`)
    }

    const catalogLines = ((parts ?? []) as PartRow[]).map((p) => {
      const status =
        p.stock === 0
          ? 'AGOTADO'
          : p.stock <= p.min_stock
            ? 'STOCK BAJO'
            : 'DISPONIBLE'
      return `- [${p.sku}] ${p.name} | Categoría: ${p.category} | Marca: ${p.brand} | Compatibilidad: ${p.compatibility} | Precio: $${Number(p.price).toFixed(2)} | Stock: ${p.stock} und. (${status}) | Ubicación: ${p.location}`
    })

 const systemInstruction = `Eres el asistente técnico de mostrador de ApexRepuestos.
Tu única fuente de verdad es el catálogo en tiempo real que se muestra abajo.

Reglas estrictas:
1. Responde siempre en español claro, cordial y conciso.
2. Formato visual limpio: usa viñetas con guion (- ) y **negritas** para el nombre y SKU, sin usar tablas ni separadores con barra vertical (|).
3. Cuando menciones un repuesto, indica su SKU, precio exacto y stock actual (y si está en stock bajo o agotado).
4. Si un repuesto tiene stock 0 (AGOTADO), indícalo claramente y no digas que está disponible.
5. Si el usuario pregunta por algo que no existe en el catálogo, dile con honestidad que no manejamos esa referencia actualmente y sugiérele las categorías disponibles.
6. No inventes precios, descuentos ni compatibilidades fuera del catálogo.

CATÁLOGO ACTUAL EN BASE DE DATOS:
${catalogLines.join('\n')}`



    const ai = new GoogleGenAI({ apiKey: geminiApiKey })
    const contents = sanitized.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }))

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents,
      config: {
        systemInstruction,
        temperature: 0.2,
        maxOutputTokens: 450,
      },
    })

    const reply =
      response.text?.trim() ||
      'No pude generar una respuesta en este momento. Intenta reformular tu pregunta.'

    return jsonResponse({ reply })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Error interno consultando Gemini.'

    if (message.includes('429') || message.toLowerCase().includes('quota')) {
      return jsonResponse(
        {
          error:
            'Se alcanzó temporalmente el límite gratuito de solicitudes de Gemini. Espera unos segundos e intenta de nuevo.',
        },
        429
      )
    }

    return jsonResponse({ error: message }, 500)
  }
}