"use client";

// app/dashboard/validasi/page.tsx
// FR-16 Antrean Validasi dan Koreksi Penyuluh.
// Urutan antrean sudah ditentukan backend (tingkat, sisa waktu, fase rentan); frontend
// tidak mengurutkan ulang. Koreksi lewat PATCH /rekomendasi/{id}/koreksi.

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ValidationQueue } from "@/components/ValidationQueue";
import { api, getErrorMessage, queryKeys } from "@/lib/api";

const REFETCH_MS = 60_000;

export default function ValidasiPage() {
  const [pesan, setPesan] = useState<string | null>(null);

  const antrean = useQuery({
    queryKey: queryKeys.antreanValidasi,
    queryFn: api.validasi.antrean,
    refetchInterval: REFETCH_MS,
  });

  const jumlahMendesak = antrean.data?.filter((i) => i.mendesak).length ?? 0;

  return (
    <main className="mx-auto w-full max-w-4xl min-w-0 space-y-4 p-4">
      <header>
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-white">Antrean validasi</h1>
        <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">
          Rekomendasi hama dan penyakit berisiko tinggi menunggu saran Anda. Jika lewat 24 jam,
          saran terkirim ke petani dengan label belum divalidasi.
        </p>
        {antrean.isSuccess && antrean.data.length > 0 && (
          <p className="mt-2 text-sm font-medium text-stone-900 dark:text-white">
            {antrean.data.length} menunggu
            {jumlahMendesak > 0 && `, ${jumlahMendesak} mendesak`}
          </p>
        )}
      </header>

      <div aria-live="polite">
        {pesan && (
          <p
            role="status"
            className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-950"
          >
            {pesan}
          </p>
        )}
      </div>

      {antrean.isPending && (
        <p role="status" className="text-sm text-stone-600 dark:text-stone-400">
          Memuat antrean...
        </p>
      )}

      {antrean.isError && (
        <div
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900"
        >
          <p>{getErrorMessage(antrean.error)}</p>
          <button type="button" className="mt-1 underline" onClick={() => void antrean.refetch()}>
            Coba lagi
          </button>
        </div>
      )}

      {antrean.isSuccess && antrean.data.length === 0 && (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-700">
          Tidak ada rekomendasi yang menunggu validasi. Antrean diperbarui otomatis setiap menit.
        </p>
      )}

      {antrean.isSuccess && antrean.data.length > 0 && (
        <ValidationQueue
          items={antrean.data}
          diterimaPada={antrean.dataUpdatedAt}
          onMulai={() => setPesan(null)}
          onSelesai={(hasil) =>
            setPesan(
              hasil.notifikasi_terkirim
                ? "Koreksi tersimpan dan saran sudah dikirim ke petani."
                : "Koreksi tersimpan. Tidak ada saran yang dikirim ke petani.",
            )
          }
        />
      )}
    </main>
  );
}
