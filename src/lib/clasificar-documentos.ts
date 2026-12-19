export type TipoArchivo = 'guias' | 'facturas' | 'detracciones';

const TIPOS: TipoArchivo[] = ['guias', 'facturas', 'detracciones'];

/** Tipo de documento según el nombre del archivo, o null si no se reconoce. */
export function tipoPorNombre(nombre: string): TipoArchivo | null {
  const n = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/detrac|constancia|spot|deposito/.test(n)) return 'detracciones';
  // La factura va antes que la guía: su nombre puede citar el número de guía.
  if (/(^|[^a-z0-9])(e\d{3}|f[a-z0-9]\d{2})\s*-\s*\d|factura|(^|[^a-z])fac([^a-z]|$)/.test(n)) return 'facturas';
  if (/(^|[^a-z0-9])(eg\d{2}|[tv]\d{3})([^a-z0-9]|$)|guia/.test(n)) return 'guias';
  return null;
}

/**
 * Reparte varios archivos soltados a la vez entre los espacios vacíos.
 * Nunca reemplaza un documento ya adjunto; lo que no se puede ubicar vuelve en `sinUbicar`.
 */
export function repartirArchivos<T extends { name: string }>(archivos: T[], vacios: TipoArchivo[]) {
  const asignados = new Map<TipoArchivo, T>();
  const dudosos: T[] = [];
  const sinUbicar: T[] = [];
  for (const archivo of archivos) {
    const tipo = tipoPorNombre(archivo.name);
    if (!tipo) dudosos.push(archivo);
    else if (vacios.includes(tipo) && !asignados.has(tipo)) asignados.set(tipo, archivo);
    else sinUbicar.push(archivo);
  }
  // Solo se deduce por descarte cuando no hay ninguna ambigüedad.
  const libres = TIPOS.filter(t => vacios.includes(t) && !asignados.has(t));
  if (dudosos.length === 1 && libres.length === 1 && sinUbicar.length === 0) asignados.set(libres[0], dudosos[0]);
  else sinUbicar.push(...dudosos);
  return { asignados, sinUbicar };
}
