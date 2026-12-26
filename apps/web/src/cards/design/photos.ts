import type { Context } from '../draw';

/** Which part of a photo is shown. */
export interface Crop {
  /** 1 fills the frame without a gap. */
  readonly zoom: number;
  /** From -1 to 1, as far as the photo reaches. */
  readonly x: number;
  readonly y: number;
  /** Quarter turns, clockwise. */
  readonly quarter: 0 | 1 | 2 | 3;
}
export const WHOLE: Crop = { zoom: 1, x: 0, y: 0, quarter: 0 };

/** Sharp enough for a whole card, and small enough for the memory of a phone. */
const LONGEST = 1800;

interface Photo {
  readonly picture: HTMLCanvasElement;
  /** What is stored. */
  readonly data: Blob;
}
/** The photos of this visit. Undoing may bring a photo back, so none is forgotten. */
const photos = new Map<string, Photo>();
export const photoOf = (id: string): Photo | undefined => photos.get(id);

async function read(file: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height));
  const picture = document.createElement('canvas');
  picture.width = Math.max(1, Math.round(bitmap.width * scale));
  picture.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = picture.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, picture.width, picture.height);
  bitmap.close();
  return picture;
}

/**
 * Takes a photo of the user. Only its points are kept: the place, the time and the camera, which
 * many photos carry with them, are left behind. Fails if the browser cannot read the format.
 */
export async function takePhoto(file: Blob): Promise<string> {
  const picture = await read(file);
  // Only these can be transparent, which a JPEG cannot. Safari makes a large PNG instead of WebP.
  const type = /png|webp|gif|avif/.test(file.type) ? 'image/webp' : 'image/jpeg';
  const data = await new Promise<Blob | null>((resolve) => picture.toBlob(resolve, type, 0.9));
  if (!data) throw new Error('No picture');
  const id = crypto.randomUUID();
  photos.set(id, { picture, data });
  return id;
}

/** Brings back a photo that was stored. */
export async function recallPhoto(id: string, data: Blob): Promise<void> {
  if (!photos.has(id)) photos.set(id, { picture: await read(data), data });
}

/** Height divided by width, as the photo is turned. */
export function aspectOf(id: string, { quarter }: Crop): number {
  const picture = photos.get(id)?.picture;
  if (!picture) return 1;
  const aspect = picture.height / picture.width;
  return quarter % 2 === 0 ? aspect : 1 / aspect;
}

/** How a photo covers a frame: its scale, and how far it is moved. */
export function cover(
  photo: { readonly width: number; readonly height: number },
  { zoom, x, y, quarter }: Crop,
  width: number,
  height: number,
) {
  const lying = quarter % 2 === 1;
  const [w, h] = lying ? [photo.height, photo.width] : [photo.width, photo.height];
  const scale = Math.max(width / w, height / h) * zoom;
  return { scale, x: (x * (w * scale - width)) / 2, y: (y * (h * scale - height)) / 2 };
}

/** Fills a frame around the origin with a photo. What lies outside must be cut off already. */
export function drawPhoto(ctx: Context, id: string, crop: Crop, width: number, height: number) {
  const picture = photos.get(id)?.picture;
  if (!picture) {
    ctx.fillStyle = '#9aa3ae';
    ctx.fillRect(-width / 2, -height / 2, width, height);
    return;
  }
  const { scale, x, y } = cover(picture, crop, width, height);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(x, y);
  ctx.rotate((crop.quarter * Math.PI) / 2);
  ctx.scale(scale, scale);
  ctx.drawImage(picture, -picture.width / 2, -picture.height / 2);
  ctx.restore();
}
