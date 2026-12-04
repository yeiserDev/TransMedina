import type { EstadoViaje, Viaje } from '@/types';

export const ETIQUETA_ESTADO: Record<EstadoViaje, string> = {
  pendiente: 'Pendiente',
  facturado: 'Facturado',
  no_requiere: 'No requiere',
};

/** La facturación del viaje ya no está pendiente: se facturó o no hace falta. */
export function facturaResuelta(estado: EstadoViaje): boolean {
  return estado !== 'pendiente';
}

type ConDetraccion = Partial<Pick<Viaje, 'tipo' | 'estado' | 'detraccion'>>;

/** Solo los viajes que se facturan llevan detracción (SPOT). */
export function aplicaDetraccion(v: ConDetraccion): boolean {
  return v.tipo === 'viaje' && v.estado !== 'no_requiere';
}

export function detraccionPendiente(v: ConDetraccion): boolean {
  return aplicaDetraccion(v) && v.detraccion === 'pendiente';
}
