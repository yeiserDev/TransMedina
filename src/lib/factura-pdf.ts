// Solo para el servidor (route handlers). Serie de factura electrónica: E001 (SEE-SOL) o F001 (otros sistemas).
// Excluye a propósito las series de guía (EG03, T001…) para no confundirlas.
const PATRON = /\b(E\d{3}|F[A-Z0-9]{3})\s*-\s*0*(\d{1,8})\b/i;

function buscar(texto: string): string | null {
  const m = texto.match(PATRON);
  return m ? `${m[1].toUpperCase()}-${m[2]}` : null;
}

async function textoDelPdf(buffer: Buffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  // En Node no hay Web Worker: se registra el worker en el hilo principal.
  const g = globalThis as { pdfjsWorker?: unknown };
  g.pdfjsWorker ??= await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer), isEvalSupported: false, disableFontFace: true, verbosity: 0,
  }).promise;
  try {
    const page = await doc.getPage(1);
    const { items } = await page.getTextContent();
    return items.map(item => ('str' in item ? item.str : '')).join(' ');
  } finally {
    await doc.destroy();
  }
}

/** Número de factura (p. ej. "E001-757") leído del PDF o, si no, del nombre del archivo. */
export async function detectarNumeroFactura(buffer: Buffer, nombre: string, tipo: string): Promise<string | null> {
  if (tipo === 'application/pdf' || nombre.toLowerCase().endsWith('.pdf')) {
    try {
      const desdePdf = buscar(await textoDelPdf(buffer));
      if (desdePdf) return desdePdf;
    } catch (err) {
      console.warn('[factura-pdf] no se pudo leer el PDF', err instanceof Error ? err.message : err);
    }
  }
  return buscar(nombre.replace(/\.[^.]+$/, ''));
}
