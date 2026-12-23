export type PartCategory =
  | 'Frenos'
  | 'Filtros'
  | 'Motor y Encendido'
  | 'Suspensión'
  | 'Sistema Eléctrico'

export type StockStatus = 'available' | 'low' | 'out'

export interface Part {
  id: string
  sku: string
  name: string
  category: PartCategory
  brand: string
  compatibility: string
  price: number
  stock: number
  min_stock: number
  location: string
  updated_at: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}