"use client";

// components/InboxList.tsx
// Daftar notifikasi kotak masuk (FR-10). Dua tahap: peringatan awal dan saran pengendalian.
// Tahap dibedakan dengan teks, bukan warna saja.

import { formatTanggal } from "@/lib/date";
import type { Notifikasi, TahapNotifikasi } from "@/lib/schemas";

const TAHAP: Record<TahapNotifikasi, { judul: string; arti: string; kelas: string }> = {
  waspada: {
    judul: "Peringatan awal",
    arti: "Tahap 1: pesan waspada, periksa lahan Anda",
    kelas: "border-amber-300 bg-amber-50 text-amber-950",
  },
  saran: {
    judul: "Saran pengendalian",
    arti: "Tahap 2: saran dari penyuluh",
    kelas: "border-emerald-300 bg-emerald-50 text-emerald-950",
  },
  info: {
    judul: "Informasi",
    arti: "Pemberitahuan umum",
    kelas: "border-slate-300 bg-slate-50 text-slate-900",
  },
};

export interface InboxListProps {
  items: Notifikasi[];
  onBaca: (id: number) => void;
  /** id notifikasi yang sedang ditandai (tombolnya dinonaktifkan). */
  sedangDitandai?: number | null;
}

export function InboxList({ items, onBaca, sedangDitandai = null }: InboxListProps) {
  return (
    <ul className="space-y-3">
      {items.map((n) => {
        const t = TAHAP[n.tahap];
        return (
          <li key={n.id_notifikasi}>
            <article
              className={`min-w-0 rounded-2xl border bg-white p-4 ${n.dibaca ? "border-slate-200" : "border-emerald-500"}`}
            >
              <header className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded border px-2 py-0.5 text-xs font-semibold ${t.kelas}`}
                  title={t.arti}
                >
                  {t.judul}
                </span>
                {!n.dibaca && <span className="text-xs font-semibold text-emerald-800">Baru</span>}
                <time dateTime={n.tanggal} className="ml-auto text-xs text-slate-600">
                  {formatTanggal(n.tanggal)}
                </time>
              </header>
              <p className="mt-2 text-sm text-slate-900">{n.pesan}</p>
              {n.status_kirim === "belum_terkirim" && (
                <p className="mt-1 text-xs text-slate-600">
                  Belum terkirim ke WhatsApp. Pesan tetap tersimpan di kotak masuk ini.
                </p>
              )}
              {!n.dibaca && (
                <button
                  type="button"
                  disabled={sedangDitandai === n.id_notifikasi}
                  onClick={() => onBaca(n.id_notifikasi)}
                  aria-label={`Tandai dibaca: ${t.judul}, ${formatTanggal(n.tanggal)}`}
                  className="mt-3 rounded-full border border-brand-600 px-4 py-1.5 text-sm font-semibold text-brand-800 hover:bg-brand-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  Tandai dibaca
                </button>
              )}
            </article>
          </li>
        );
      })}
    </ul>
  );
}
