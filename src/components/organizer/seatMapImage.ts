// Unggah gambar denah (form, halaman denah, latar editor) sementara dimatikan; organizer menyusun denah manual.
export const SEAT_MAP_IMAGE_ENABLED = false;

// Gambar diperkecil dulu agar deteksi tetap cepat di browser.
const IMPORT_MAX_SIDE = 800;

/** Baca piksel gambar; nearest-neighbor agar warna kursi tidak tercampur saat diperkecil. */
export async function readPixels(file: Blob) {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, IMPORT_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const context = canvas.getContext('2d')!;
  context.imageSmoothingEnabled = false;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** Ubah gambar apa pun (denah, banner, poster) jadi JPEG (latar putih, maks. 2400 px) sebelum diunggah. */
export async function toJpeg(file: Blob, name = 'denah.jpg') {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('Gambar gagal diubah ke JPEG.');
  return new File([blob], name, { type: 'image/jpeg' });
}
