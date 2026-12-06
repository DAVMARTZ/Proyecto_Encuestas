import zlib from 'zlib';
import { promisify } from 'util';

const gzipAsync = promisify(zlib.gzip);
const gunzipAsync = promisify(zlib.gunzip);

const MAX_IMAGE_BYTES = Math.floor(2.5 * 1024 * 1024); // 2.5 MB binarios reales
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

export interface CompressedImageResult {
  compressedBuffer: Buffer;
  mimeType: string;
}

/**
 * Verifica que los magic bytes del buffer correspondan exactamente al tipo MIME declarado.
 */
export function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) {
    return false;
  }

  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  return false;
}

function decodeAndValidateImage(base64String: string): { rawBuffer: Buffer; mimeType: string } {
  if (!base64String || typeof base64String !== 'string') {
    throw new Error('La imagen proporcionada en Base64 no es válida.');
  }

  const trimmed = base64String.trim();
  const match = trimmed.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) {
    throw new Error('La foto debe ser una imagen válida en formato PNG, JPEG o WEBP.');
  }

  const mimeType = match[1].toLowerCase();
  const cleanBase64 = match[2].replace(/\s+/g, '');

  if (!ALLOWED_MIME_TYPES.has(mimeType) || cleanBase64.length === 0 || !BASE64_PATTERN.test(cleanBase64)) {
    throw new Error('La codificación Base64 de la imagen no es válida.');
  }

  const rawBuffer = Buffer.from(cleanBase64, 'base64');
  if (rawBuffer.length === 0 || rawBuffer.length > MAX_IMAGE_BYTES) {
    throw new Error('La foto de perfil supera el tamaño máximo permitido (2.5 MB).');
  }

  if (!hasValidImageMagicBytes(rawBuffer, mimeType)) {
    throw new Error('El contenido del archivo no corresponde a una imagen PNG, JPEG o WEBP válida.');
  }

  return { rawBuffer, mimeType };
}

/**
 * Comprime de forma asíncrona una imagen Base64 validada a un Buffer binario usando gzip (nivel 6)
 * sin bloquear el Event Loop de Node.js.
 */
export async function compressImageAsync(base64String: string): Promise<CompressedImageResult> {
  const { rawBuffer, mimeType } = decodeAndValidateImage(base64String);
  const compressedBuffer = await gzipAsync(rawBuffer, { level: 6 });

  return {
    compressedBuffer,
    mimeType,
  };
}

/**
 * Descomprime de forma asíncrona un Buffer binario (almacenado como BYTEA)
 * y lo reconstruye como Data URL Base64.
 */
export async function decompressImageAsync(
  compressedBuffer?: Buffer | null,
  mimeType?: string | null
): Promise<string | undefined> {
  if (!compressedBuffer || compressedBuffer.length === 0) {
    return undefined;
  }

  const actualMimeType = mimeType && ALLOWED_MIME_TYPES.has(mimeType) ? mimeType : 'image/jpeg';
  try {
    const decompressedBuffer = await gunzipAsync(compressedBuffer);
    return `data:${actualMimeType};base64,${decompressedBuffer.toString('base64')}`;
  } catch {
    // Fallback para registros legacy guardados sin comprimir
    return `data:${actualMimeType};base64,${compressedBuffer.toString('base64')}`;
  }
}

/**
 * Versión síncrona mantenida por compatibilidad (con validación de magic bytes).
 */
export function compressImage(base64String: string): CompressedImageResult {
  const { rawBuffer, mimeType } = decodeAndValidateImage(base64String);
  const compressedBuffer = zlib.gzipSync(rawBuffer, { level: 6 });
  return { compressedBuffer, mimeType };
}

export function decompressImage(
  compressedBuffer?: Buffer | null,
  mimeType?: string | null
): string | undefined {
  if (!compressedBuffer || compressedBuffer.length === 0) {
    return undefined;
  }
  const actualMimeType = mimeType && ALLOWED_MIME_TYPES.has(mimeType) ? mimeType : 'image/jpeg';
  try {
    const decompressedBuffer = zlib.gunzipSync(compressedBuffer);
    return `data:${actualMimeType};base64,${decompressedBuffer.toString('base64')}`;
  } catch {
    return `data:${actualMimeType};base64,${compressedBuffer.toString('base64')}`;
  }
}
