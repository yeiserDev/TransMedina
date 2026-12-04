import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { uploadFileToDrive } from '@/lib/drive';
import { createAdminClient } from '@/lib/supabase/server';
import { detectarNumeroFactura } from '@/lib/factura-pdf';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Sesión expirada — vuelve a iniciar sesión' }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get('file') as File;
  const viajeId = formData.get('viajeId') as string;
  const tipo = formData.get('tipo') as 'guias' | 'facturas' | 'detracciones';

  if (!file || !viajeId || !tipo) {
    return NextResponse.json({ error: 'Faltan parámetros' }, { status: 400 });
  }

  if (!process.env.GOOGLE_DRIVE_FOLDER_ID) {
    return NextResponse.json({ error: 'GOOGLE_DRIVE_FOLDER_ID no configurado' }, { status: 500 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const driveId = await uploadFileToDrive(
      session.accessToken,
      buffer,
      file.name,
      file.type,
      tipo
    );

    const supabase = await createAdminClient();
    const campo =
      tipo === 'guias'
        ? 'drive_id_guia'
        : tipo === 'facturas'
        ? 'drive_id_factura'
        : 'drive_id_detraccion';

    const updatePayload: Record<string, string> = { [campo]: driveId };
    if (tipo === 'detracciones') {
      updatePayload.detraccion = 'realizado';
    }
    if (tipo === 'facturas') {
      // Subir la factura la marca como emitida; el número se toma del propio PDF.
      updatePayload.estado = 'facturado';
      const numero = await detectarNumeroFactura(buffer, file.name, file.type);
      if (numero) updatePayload.numero_factura = numero;
    }

    const { error: dbError } = await supabase
      .from('viajes')
      .update(updatePayload)
      .eq('id', viajeId);

    if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 });

    return NextResponse.json({ driveId, cambios: updatePayload });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[drive upload]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
