-- Estado de factura "no_requiere": viajes que no se facturan (p. ej. retornos gratis).
BEGIN;
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT con.conname FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public' AND rel.relname = 'viajes' AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%estado%facturado%'
  LOOP
    EXECUTE format('ALTER TABLE public.viajes DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;
ALTER TABLE public.viajes ADD CONSTRAINT viajes_estado_check
  CHECK (estado IN ('pendiente', 'facturado', 'no_requiere'));
COMMIT;
