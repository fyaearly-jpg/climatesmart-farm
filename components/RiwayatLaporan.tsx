// components/RiwayatLaporan.tsx
// Daftar laporan serangan dan koreksi penyuluh pada halaman riwayat (petani dan penyuluh).

import { kelasKartu, redup } from "@/components/ui/styles";
import { formatTanggal } from "@/lib/date";
import { LABEL_STATUS_VALIDASI } from "@/lib/label";
import type { Riwayat } from "@/lib/schemas.should";

const LABEL_KEPARAHAN = { ringan: "Ringan", sedang: "Sedang", berat: "Berat" } as const;

export interface RiwayatLaporanProps {
  laporan: Riwayat["laporan"];
  koreksi: Riwayat["koreksi"];
}

export function RiwayatLaporan({ laporan, koreksi }: RiwayatLaporanProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className={kelasKartu} aria-labelledby="judul-laporan">
        <h2 id="judul-laporan" className="font-semibold text-stone-800 dark:text-white">
          Laporan serangan
        </h2>
        {laporan.length === 0 ? (
          <p className={`mt-2 text-sm ${redup}`}>Belum ada laporan serangan pada periode ini.</p>
        ) : (
          <ul className="mt-2 divide-y divide-stone-200 text-sm dark:divide-white/10">
            {laporan.map((l) => (
              <li
                key={`${l.tanggal}-${l.nama}`}
                className="flex flex-wrap justify-between gap-2 py-2"
              >
                <span className="font-medium text-stone-800 dark:text-stone-100">{l.nama}</span>
                <span className={redup}>
                  {LABEL_KEPARAHAN[l.keparahan]}, {formatTanggal(l.tanggal)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={kelasKartu} aria-labelledby="judul-koreksi">
        <h2 id="judul-koreksi" className="font-semibold text-stone-800 dark:text-white">
          Koreksi penyuluh
        </h2>
        {koreksi.length === 0 ? (
          <p className={`mt-2 text-sm ${redup}`}>Belum ada koreksi penyuluh pada periode ini.</p>
        ) : (
          <ul className="mt-2 divide-y divide-stone-200 text-sm dark:divide-white/10">
            {koreksi.map((k) => (
              <li key={`${k.tanggal}-${k.nama}`} className="py-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-medium text-stone-800 dark:text-stone-100">{k.nama}</span>
                  <span className={redup}>
                    {LABEL_STATUS_VALIDASI[k.status_validasi]}, {formatTanggal(k.tanggal)}
                  </span>
                </div>
                {k.catatan && <p className={`mt-0.5 ${redup}`}>Catatan: {k.catatan}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
