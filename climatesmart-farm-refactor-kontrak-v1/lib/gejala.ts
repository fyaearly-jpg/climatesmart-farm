// lib/gejala.ts — pencocokan gejala untuk halaman Kenali Hama dan Penyakit. Murni di sisi klien:
// hasilnya indikasi awal dari katalog, BUKAN diagnosis.

import type { KatalogItem } from "./schemas.should";

export interface KecocokanGejala {
  item: KatalogItem;
  cocok: string[];
  /** Bagian gejala katalog yang dipilih pengguna, 0 sampai 1. */
  proporsi: number;
}

/** Semua gejala unik dari katalog, urut abjad. */
export function daftarGejala(katalog: KatalogItem[]): string[] {
  return Array.from(new Set(katalog.flatMap((k) => k.gejala))).sort((a, b) =>
    a.localeCompare(b, "id"),
  );
}

/** Urut dari yang paling banyak gejalanya cocok; item tanpa gejala cocok dibuang. */
export function cocokkanGejala(katalog: KatalogItem[], terpilih: string[]): KecocokanGejala[] {
  const pilihan = new Set(terpilih);
  return katalog
    .map((item) => {
      const cocok = item.gejala.filter((g) => pilihan.has(g));
      return {
        item,
        cocok,
        proporsi: item.gejala.length === 0 ? 0 : cocok.length / item.gejala.length,
      };
    })
    .filter((h) => h.cocok.length > 0)
    .sort((a, b) => b.cocok.length - a.cocok.length || b.proporsi - a.proporsi);
}
