// lib/form.ts
// Pembantu formulir sisi klien.

const FORMAT_ANGKA = /^-?\d+(\.\d+)?$/;

/**
 * "-7,6298" dan "-7.6298" sama-sama diterima. Kosong, huruf, atau notasi ilmiah menghasilkan NaN,
 * yang ditolak oleh skema Zod dengan pesan yang jelas.
 */
export function parseAngka(teks: string): number {
  const t = teks.trim().replace(",", ".");
  return FORMAT_ANGKA.test(t) ? Number(t) : Number.NaN;
}

/** Format yang sama dengan Google Maps: titik desimal, lintang lalu bujur. */
export function formatKoordinat(lat: number, lon: number): string {
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

/**
 * Membaca koordinat hasil salin dari Google Maps, contoh "-7.6298, 111.5239".
 * Pemisah boleh koma, titik koma, atau spasi. Di luar rentang lintang dan bujur -> null.
 */
export function parseKoordinatTempel(teks: string): { lat: number; lon: number } | null {
  const cocok = /^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(teks);
  if (!cocok) return null;
  const lat = Number(cocok[1]);
  const lon = Number(cocok[2]);
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}
