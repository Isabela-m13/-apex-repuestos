-- 1. Tabla principal de repuestos
CREATE TABLE IF NOT EXISTS public.parts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  brand TEXT NOT NULL,
  compatibility TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL CHECK (stock >= 0),
  min_stock INTEGER NOT NULL DEFAULT 3 CHECK (min_stock >= 0),
  location TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índice útil para ordenamiento y filtrado por categoría
CREATE INDEX IF NOT EXISTS idx_parts_category ON public.parts (category);

-- 2. Seguridad (RLS): lectura pública sin login, pero escritura bloqueada directamente
ALTER TABLE public.parts ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.parts TO anon, authenticated;

DROP POLICY IF EXISTS "Lectura pública de repuestos" ON public.parts;
CREATE POLICY "Lectura pública de repuestos"
  ON public.parts
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 3. Función RPC atómica para simular salidas (-N) o ajustes (+N / -N)
CREATE OR REPLACE FUNCTION public.adjust_part_stock(
  p_part_id UUID,
  p_delta INTEGER
)
RETURNS public.parts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated public.parts;
BEGIN
  IF p_delta = 0 THEN
    RAISE EXCEPTION 'El ajuste de stock no puede ser cero.';
  END IF;

  UPDATE public.parts
  SET
    stock = stock + p_delta,
    updated_at = NOW()
  WHERE id = p_part_id
    AND stock + p_delta >= 0
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    IF NOT EXISTS (SELECT 1 FROM public.parts WHERE id = p_part_id) THEN
      RAISE EXCEPTION 'Repuesto no encontrado.';
    ELSE
      RAISE EXCEPTION 'Stock insuficiente para realizar la salida solicitada.';
    END IF;
  END IF;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.adjust_part_stock(UUID, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.adjust_part_stock(UUID, INTEGER) TO anon, authenticated;

-- 4. Datos iniciales realistas (15 repuestos en 5 categorías)
-- Incluye stock saludable, stock bajo (<= min_stock) y 1 agotado para probar estados y chatbot
INSERT INTO public.parts (sku, name, category, brand, compatibility, price, stock, min_stock, location)
VALUES
  ('FRN-BRM-402', 'Juego de Pastillas de Freno Delanteras Cerámicas', 'Frenos', 'Brembo', 'Mazda 3 / CX-30 (2019-2025)', 68.50, 14, 4, 'Pasillo A · Estante 02'),
  ('FRN-TRW-118', 'Disco de Freno Ventilado 300mm (Par)', 'Frenos', 'TRW', 'Toyota Corolla / Yaris Cross', 112.00, 3, 3, 'Pasillo A · Estante 04'),
  ('FRN-ATE-095', 'Líquido de Frenos DOT 4 Sintético 1L', 'Frenos', 'ATE', 'Uso universal sistemas ABS/ESP', 16.90, 22, 5, 'Pasillo A · Estante 01'),

  ('FLT-MNN-712', 'Filtro de Aceite Blindado Alta Retención', 'Filtros', 'Mann-Filter', 'Volkswagen Jetta / Golf 1.4 TSI', 14.50, 28, 6, 'Pasillo B · Estante 01'),
  ('FLT-BSH-304', 'Filtro de Aire de Motor Celulosa', 'Filtros', 'Bosch', 'Chevrolet Onix / Tracker Turbo', 19.00, 2, 4, 'Pasillo B · Estante 03'),
  ('FLT-MHL-550', 'Filtro de Cabina con Carbón Activado', 'Filtros', 'Mahle', 'Kia Sportage / Hyundai Tucson', 21.80, 9, 3, 'Pasillo B · Estante 05'),

  ('MTR-NGK-881', 'Bujía Iridium IX (Unidad)', 'Motor y Encendido', 'NGK', 'Honda Civic / CR-V 1.5T', 15.20, 32, 8, 'Pasillo C · Estante 02'),
  ('MTR-GTZ-210', 'Kit Correa de Distribución + Tensor', 'Motor y Encendido', 'Gates', 'Renault Duster / Logan 1.6 16V', 94.00, 5, 2, 'Pasillo C · Estante 06'),
  ('MTR-DNS-640', 'Bobina de Encendido Tipo Lápiz', 'Motor y Encendido', 'Denso', 'Toyota Hilux / Fortuner 2.7', 58.00, 0, 2, 'Pasillo C · Estante 04'),

  ('SSP-KYB-334', 'Amortiguador Delantero Presurizado Gas', 'Suspensión', 'KYB', 'Nissan Versa / Kicks (2020-2025)', 76.00, 8, 2, 'Pasillo D · Estante 01'),
  ('SSP-LMF-901', 'Rótula Inferior de Suspensión Reforzada', 'Suspensión', 'Lemförder', 'Ford Ranger T6 / T7', 41.50, 2, 3, 'Pasillo D · Estante 03'),
  ('SSP-MOG-129', 'Terminal de Dirección Exterior', 'Suspensión', 'Moog', 'Suzuki Swift / Vitara', 27.40, 11, 4, 'Pasillo D · Estante 05'),

  ('ELC-BSH-072', 'Batería AGM Start-Stop 12V 70Ah', 'Sistema Eléctrico', 'Bosch', 'Vehículos con sistema Start-Stop', 185.00, 4, 2, 'Zona E · Tarima 01'),
  ('ELC-VLO-514', 'Alternador 12V 110A Reemplazo OEM', 'Sistema Eléctrico', 'Valeo', 'Peugeot 208 / Citroën C3', 210.00, 1, 2, 'Zona E · Estante 02'),
  ('ELC-OSR-903', 'Kit Bombillos LED H7 6000K (Par)', 'Sistema Eléctrico', 'Osram', 'Ópticas proyector H7 12V', 49.90, 15, 4, 'Zona E · Estante 04')
ON CONFLICT (sku) DO NOTHING;