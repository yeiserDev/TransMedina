'use client';

import { useState, useRef } from 'react';
import {
  Upload,
  ExternalLink,
  Loader2,
  Check,
  Eye,
  RefreshCw,
  Truck,
  Receipt,
  Coins,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDoc } from '@/lib/documentos';
import { repartirArchivos, type TipoArchivo } from '@/lib/clasificar-documentos';
import type { Viaje } from '@/types';
import DrivePreviewModal from './DrivePreviewModal';
import cardStyles from './DocumentCards.module.css';

export type { TipoArchivo };

type EstadoSubida = 'subiendo' | 'listo';

const ACEPTA = '.pdf,.png,.jpg,.jpeg';
const ICONOS = { guias: Truck, facturas: Receipt, detracciones: Coins };
const esAceptado = (file: File) => /\.(pdf|png|jpe?g)$/i.test(file.name);

interface ArchivoCardProps {
  tipo: TipoArchivo;
  label: string;
  sublabel: string;
  driveId: string | null;
  estado?: EstadoSubida;
  dragging: boolean;
  readOnly: boolean;
  onFile: (file: File) => void;
  onPreview: (driveId: string, label: string) => void;
}

function ArchivoCard({ tipo, label, sublabel, driveId, estado, dragging, readOnly, onFile, onPreview }: ArchivoCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const tieneArchivo = Boolean(driveId);
  const esZonaCarga = !readOnly && !tieneArchivo && !estado;
  const Icon = ICONOS[tipo];

  return (
    <article
      className={cardStyles.card}
      data-tipo={tipo}
      data-empty={!tieneArchivo}
      data-dragging={dragging}
      data-done={estado === 'listo'}
      onClick={() => { if (esZonaCarga) inputRef.current?.click(); }}
      style={{ cursor: esZonaCarga ? 'pointer' : 'default' }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACEPTA}
        hidden
        onClick={e => e.stopPropagation()}
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
        aria-label={`Subir ${label.toLowerCase()}`}
      />

      <div className={cardStyles.head}>
        <div className={cardStyles.iconBox} data-type={tipo}>
          <Icon size={18} />
          {tieneArchivo && (
            <span className={cardStyles.iconCheck} title="Documento adjunto">
              <Check size={10} strokeWidth={3} />
            </span>
          )}
        </div>
        <div className={cardStyles.meta}>
          <span className={cardStyles.docTitle}>{label}</span>
          <span className={cardStyles.docNumber} title={sublabel}>{sublabel}</span>
        </div>
      </div>

      <div className={cardStyles.actions} onClick={e => e.stopPropagation()}>
        {estado === 'subiendo' ? (
          <div className={cardStyles.uploadingState} role="status">
            <Loader2 size={13} className="animate-spin text-amber-600" />
            <span>Subiendo…</span>
          </div>
        ) : estado === 'listo' ? (
          <div className={cardStyles.doneState} role="status">
            <Check size={13} />
            <span>¡Guardado!</span>
          </div>
        ) : dragging ? (
          <span className={cardStyles.dropHint} data-active="true">
            {tieneArchivo ? 'Suelta para reemplazar' : 'Suelta para subir'}
          </span>
        ) : tieneArchivo ? (
          <>
            <button type="button" className={cardStyles.btnPrimary}
              onClick={() => onPreview(driveId!, `${label} · ${sublabel}`)} title={`Ver ${label.toLowerCase()}`}>
              <Eye size={13} />
              <span>Ver</span>
            </button>
            <a href={`https://drive.google.com/file/d/${driveId}/view`} target="_blank" rel="noopener noreferrer"
              className={cardStyles.iconBtn} title={`Abrir ${label.toLowerCase()} en Google Drive`}>
              <ExternalLink size={13} />
            </a>
            {!readOnly && (
              <button type="button" className={cardStyles.iconBtn}
                onClick={() => inputRef.current?.click()} title={`Reemplazar ${label.toLowerCase()}`}>
                <RefreshCw size={13} />
              </button>
            )}
          </>
        ) : readOnly ? (
          <span className={cardStyles.dropHint}>Sin adjuntar</span>
        ) : (
          <>
            <button type="button" className={cardStyles.btnUpload}
              onClick={() => inputRef.current?.click()} title={`Subir ${label.toLowerCase()}`}>
              <Upload size={13} />
              <span>Subir</span>
            </button>
            <span className={`${cardStyles.dropHint} ${cardStyles.soloMouse}`}>o arrastra aquí</span>
          </>
        )}
      </div>
    </article>
  );
}

interface Props {
  variant?: 'rows' | 'cards';
  readOnly?: boolean;
  viajeId: string;
  driveIdGuia: string | null;
  driveIdFactura: string | null;
  driveIdDetraccion?: string | null;
  numeroGuia?: string | null;
  numeroFactura?: string | null;
  montoDetraccion?: number | null;
  onUploaded?: (tipo: TipoArchivo, driveId: string, cambios?: Partial<Viaje>) => void;
  onPreviewCustom?: (driveId: string, label: string) => void;
}

export default function ArchivosDrive({
  readOnly = false,
  viajeId,
  driveIdGuia,
  driveIdFactura,
  driveIdDetraccion,
  numeroGuia,
  numeroFactura,
  montoDetraccion,
  onUploaded,
  onPreviewCustom,
}: Props) {
  const [internalPreview, setInternalPreview] = useState<{
    driveId: string;
    label: string;
  } | null>(null);

  const [estados, setEstados] = useState<Partial<Record<TipoArchivo, EstadoSubida>>>({});
  // Tarjeta bajo el cursor al arrastrar; 'todas' cuando se arrastran varios archivos.
  const [arrastre, setArrastre] = useState<TipoArchivo | 'todas' | null>(null);

  const documentos = [
    {
      tipo: 'guias' as const,
      label: 'Guía Transportista',
      sublabel: numeroGuia ? formatDoc(numeroGuia) || 'Sin número' : 'Sin número registrado',
      driveId: driveIdGuia,
    },
    {
      tipo: 'facturas' as const,
      label: 'Factura Electrónica',
      sublabel: numeroFactura ? formatDoc(numeroFactura) || 'Sin número' : 'Pendiente de facturación',
      driveId: driveIdFactura,
    },
    {
      tipo: 'detracciones' as const,
      label: 'Constancia Detracción',
      sublabel: montoDetraccion ? `SPOT 4% · S/ ${montoDetraccion.toFixed(2)}` : 'Banco de la Nación · 4%',
      driveId: driveIdDetraccion ?? null,
    },
  ];

  const subir = async (tipo: TipoArchivo, file: File) => {
    if (readOnly || estados[tipo] === 'subiendo') return;
    if (!esAceptado(file)) {
      toast.error(`"${file.name}" no es válido. Usa PDF, PNG o JPG.`);
      return;
    }
    const { label } = documentos.find(d => d.tipo === tipo)!;
    const marcar = (estado?: EstadoSubida) => setEstados(prev => ({ ...prev, [tipo]: estado }));
    marcar('subiendo');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('viajeId', viajeId);
      fd.append('tipo', tipo);
      const res = await fetch('/api/drive', { method: 'POST', body: fd });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const { driveId, cambios } = await res.json() as { driveId: string; cambios?: Partial<Viaje> };
      onUploaded?.(tipo, driveId, cambios);
      marcar('listo');
      toast.success(cambios?.numero_factura ? `${label} subida · ${cambios.numero_factura} marcada como facturada` : `${label} subida correctamente`);
      setTimeout(() => marcar(undefined), 2500);
    } catch (err) {
      marcar(undefined);
      toast.error(`No se pudo subir ${label}: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }
  };

  const tarjetaDe = (e: React.DragEvent) =>
    ((e.target as Element).closest?.('[data-tipo]')?.getAttribute('data-tipo') ?? null) as TipoArchivo | null;

  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    if (readOnly) { e.dataTransfer.dropEffect = 'none'; return; }
    e.dataTransfer.dropEffect = 'copy';
    setArrastre(e.dataTransfer.items.length > 1 ? 'todas' : tarjetaDe(e) ?? 'todas');
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    setArrastre(null);
    if (readOnly) return;
    const files = Array.from(e.dataTransfer.files);
    const tarjeta = tarjetaDe(e);
    if (files.length === 1 && tarjeta) { void subir(tarjeta, files[0]); return; }

    const vacios = documentos.filter(d => !d.driveId && !estados[d.tipo]).map(d => d.tipo);
    const { asignados, sinUbicar } = repartirArchivos(files, vacios);
    asignados.forEach((file, tipo) => { void subir(tipo, file); });
    if (sinUbicar.length) {
      toast.error(`No se subió: ${sinUbicar.map(f => f.name).join(', ')}. Suéltalo solo, encima de su tarjeta.`);
    }
  };

  const handlePreview = (driveId: string, label: string) => {
    if (onPreviewCustom) {
      onPreviewCustom(driveId, label);
    } else {
      setInternalPreview({ driveId, label });
    }
  };

  const totalAdjuntos = documentos.filter(d => d.driveId).length;

  return (
    <div
      className={cardStyles.wrapper}
      onDragOver={handleDragOver}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setArrastre(null); }}
      onDrop={handleDrop}
    >
      {/* Header with summary count and animated completion dots */}
      <div className={cardStyles.summaryHeader}>
        <div className={cardStyles.summaryText}>
          <span className={cardStyles.summaryTitle}>Documentos</span>
          <span className={cardStyles.summaryCounter}>
            {totalAdjuntos} de 3 listos
          </span>
        </div>

        <div
          className={cardStyles.progressBar}
          aria-label={`${totalAdjuntos} de 3 documentos adjuntados`}
        >
          {documentos.map(d => (
            <span key={d.tipo} className={cardStyles.progressDot} data-active={Boolean(d.driveId)} title={d.label} />
          ))}
        </div>
      </div>

      <div className={cardStyles.gridBox}>
        <div className={cardStyles.grid}>
          {documentos.map(d => (
            <ArchivoCard
              key={d.tipo}
              {...d}
              estado={estados[d.tipo]}
              dragging={arrastre === d.tipo || (arrastre === 'todas' && !d.driveId && !estados[d.tipo])}
              readOnly={readOnly}
              onFile={file => { void subir(d.tipo, file); }}
              onPreview={handlePreview}
            />
          ))}
        </div>
      </div>

      {/* Internal modal fallback when no custom preview is provided */}
      {internalPreview && (
        <DrivePreviewModal
          driveId={internalPreview.driveId}
          label={internalPreview.label}
          onClose={() => setInternalPreview(null)}
        />
      )}
    </div>
  );
}
