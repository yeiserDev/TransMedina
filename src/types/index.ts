export type EstadoViaje = 'pendiente' | 'facturado' | 'no_requiere';
export type EstadoDetraccion = 'pendiente' | 'realizado';
export type TipoRegistro = 'viaje' | 'saldo_anterior' | 'deposito';
export type Cadena = 'ripley' | 'oechsle';
export type FiltroCadena = Cadena | 'general';

export interface Viaje {
  id: string;
  tipo: TipoRegistro;
  cadena: Cadena | null;
  fecha_carga: string;
  fecha_traslado: string;
  mes: string;
  descripcion: string;
  numero_guia: string | null;
  estado: EstadoViaje;
  numero_factura: string | null;
  detraccion: EstadoDetraccion;
  monto: number;
  drive_id_guia: string | null;
  drive_id_factura: string | null;
  drive_id_detraccion: string | null;
  created_at: string;
  updated_at: string;
}

export type ViajeInsert = Omit<Viaje, 'id' | 'created_at' | 'updated_at'>;
export type ViajeUpdate = Partial<ViajeInsert>;

export interface FiltrosViaje {
  cadena?: FiltroCadena;
  mes?: string;
  estado?: EstadoViaje;
  detraccion?: EstadoDetraccion;
  descripcion?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
}

export interface ResumenMensual {
  mes: string;
  total_viajes: number;
  monto_total: number;
  facturados: number;
  pendientes: number;
  detracciones_pendientes: number;
}
