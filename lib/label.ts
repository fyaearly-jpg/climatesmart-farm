// lib/label.ts — teks tampilan untuk kode dari KONTRAK (bahasa Indonesia, tanpa kode mentah di layar).

import type { Aktivitas, StatusJadwal, StatusValidasi, Tingkat } from "./schemas";

export const LABEL_AKTIVITAS: Record<Aktivitas, string> = {
  tanam: "Tanam",
  pemupukan: "Pemupukan",
  penyemprotan: "Penyemprotan",
  panen: "Panen",
};

export const LABEL_STATUS_JADWAL: Record<StatusJadwal, string> = {
  direkomendasikan: "Direkomendasikan",
  ditunda: "Ditunda",
  siaga: "Siaga",
};

export const LABEL_STATUS_VALIDASI: Record<StatusValidasi, string> = {
  menunggu: "Menunggu validasi",
  disetujui: "Disetujui penyuluh",
  diubah: "Diubah penyuluh",
  ditolak: "Ditolak penyuluh",
};

export const LABEL_TINGKAT: Record<Tingkat, string> = {
  rendah: "Rendah",
  sedang: "Sedang",
  tinggi: "Tinggi",
};

const NAMA_KODE: Record<string, string> = {
  blas: "Blas",
  kresek: "Kresek (hawar daun bakteri)",
  wereng_coklat: "Wereng coklat",
  penggerek_batang: "Penggerek batang",
  tikus: "Tikus",
};

/** `wereng_coklat` -> "Wereng coklat"; kode yang belum dikenal diubah jadi kalimat biasa. */
export function namaKode(kode: string): string {
  const dikenal = NAMA_KODE[kode];
  if (dikenal) return dikenal;
  const teks = kode.replaceAll("_", " ");
  return teks.charAt(0).toUpperCase() + teks.slice(1);
}
