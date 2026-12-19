"use client";

// components/ActionButtons.tsx
// Tiga aksi koreksi penyuluh (KONTRAK bagian 9): setujui, ubah, tolak. Setiap tombol membawa
// nama rekomendasinya di aria-label, supaya pembaca layar bisa membedakan antar kartu.

import type { AksiKoreksi } from "@/lib/schemas";

const TOMBOL: { aksi: AksiKoreksi; teks: string; kelas: string }[] = [
  {
    aksi: "setujui",
    teks: "Setujui",
    kelas:
      "bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow hover:-translate-y-0.5 focus-visible:ring-brand-500",
  },
  {
    aksi: "ubah",
    teks: "Ubah",
    kelas:
      "border border-brand-300 text-brand-800 hover:bg-brand-50 focus-visible:ring-brand-400 dark:border-white/20 dark:text-brand-200 dark:hover:bg-white/10",
  },
  {
    aksi: "tolak",
    teks: "Tolak",
    kelas:
      "border border-red-300 text-red-800 hover:bg-red-50 focus-visible:ring-red-400 dark:border-red-800 dark:text-red-200 dark:hover:bg-red-950/40",
  },
];

export interface ActionButtonsProps {
  /** Dipakai untuk aria-label, contoh "Blas, Sawah Utara". */
  konteks: string;
  onAksi: (aksi: AksiKoreksi) => void;
  disabled?: boolean;
  className?: string;
}

export function ActionButtons({ konteks, onAksi, disabled, className = "" }: ActionButtonsProps) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {TOMBOL.map((t) => (
        <button
          key={t.aksi}
          type="button"
          disabled={disabled}
          aria-label={`${t.teks} ${konteks}`}
          onClick={() => onAksi(t.aksi)}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 ${t.kelas}`}
        >
          {t.teks}
        </button>
      ))}
    </div>
  );
}
