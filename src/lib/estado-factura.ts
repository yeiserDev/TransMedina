import type { EstadoViaje } from '@/types';

export const ETIQUETA_ESTADO: Record<EstadoViaje, string> = {
  pendiente: 'Pendiente',
  facturado: 'Facturado',
  no_requiere: 'No requiere',
};

/** La facturación del viaje ya no está pendiente: se facturó o no hace falta. */
export function facturaResuelta(estado: EstadoViaje): boolean {
  return estado !== 'pendiente';
}
