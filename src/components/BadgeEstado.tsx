'use client';

import { EstadoDetraccion, EstadoViaje } from '@/types';
import { CheckCircle2, Clock, Loader2, MinusCircle } from 'lucide-react';
import { ETIQUETA_ESTADO } from '@/lib/estado-factura';

export function badgeBaseFacturacion(descripcion: string): number {
  return descripcion?.toLowerCase().includes('pucallpa') ? 2000 : 1000;
}

export function BadgeEstado({ estado }: { estado: EstadoViaje }) {
  const style = estado === 'facturado'
    ? { background: '#E6F4EC', color: '#166534' }
    : estado === 'no_requiere'
      ? { background: '#F1F0EE', color: '#57534E' }
      : { background: '#FEF9E6', color: '#92400E' };
  const Icon = estado === 'facturado' ? CheckCircle2 : estado === 'no_requiere' ? MinusCircle : Clock;
  return (
    <span className="badge-pill" style={style} title={estado === 'no_requiere' ? 'Este viaje no requiere factura' : undefined}>
      <Icon size={11} />
      {ETIQUETA_ESTADO[estado] ?? 'Pendiente'}
    </span>
  );
}

export function ToggleDetraccion({
  estado,
  detraccion,
  viajeId,
  descripcion,
  onToggle,
  loading,
  readOnly = false,
}: {
  estado?: EstadoViaje;
  detraccion: EstadoDetraccion;
  viajeId: string;
  descripcion?: string;
  onToggle: (id: string, valor: EstadoDetraccion) => void;
  loading?: boolean;
  readOnly?: boolean;
}) {
  if (estado === 'no_requiere') {
    return (
      <span className="badge-pill" style={{ background: '#F1F0EE', color: '#57534E' }} title="Sin factura no hay detracción">
        <MinusCircle size={11} />No aplica
      </span>
    );
  }
  const next: EstadoDetraccion = detraccion === 'pendiente' ? 'realizado' : 'pendiente';
  const ok = detraccion === 'realizado';
  const base = badgeBaseFacturacion(descripcion ?? '');
  const importe = base * 0.04; // S/40 (HYO) o S/80 (PUC)
  const style = ok
    ? { background: '#E6F4EC', color: '#166534' }
    : { background: '#FFF3E0', color: '#B45309' };
  const content = <>
    {loading && !readOnly
      ? <Loader2 size={11} className="animate-spin" />
      : ok ? <CheckCircle2 size={11} /> : <Clock size={11} />}
    {ok ? 'Pagada' : 'Por pagar'}
    <span style={{ opacity: 0.8, fontSize: 10, marginLeft: 2 }}>S/{importe}</span>
  </>;

  if (readOnly) return <span className="badge-pill" style={style}>{content}</span>;

  return (
    <button
      type="button"
      onClick={() => onToggle(viajeId, next)}
      disabled={loading}
      aria-pressed={ok}
      aria-label={`Detracción ${ok ? 'pagada' : 'por pagar'}, S/ ${importe}. Marcar como ${ok ? 'por pagar' : 'pagada'}`}
      title={`Marcar detracción como ${ok ? 'por pagar' : 'pagada'}`}
      className="badge-pill transition-opacity cursor-pointer disabled:opacity-50"
      style={style}
    >
      {content}
    </button>
  );
}
