"use client";

// app/dashboard/jadwal/page.tsx
// Jadwal Aktivitas (FR-08): kapan menanam, memupuk, menyemprot, dan memanen, dengan filter jenis
// aktivitas. Status "ditunda" dan "siaga" selalu disertai alasan cuaca (NFR-08).

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { LahanGate } from "@/components/LahanGate";
import { ReasonList } from "@/components/ReasonList";
import { ErrorBanner, Skeleton } from "@/components/ui/AsyncUI";
import { FilterChips } from "@/components/ui/FilterChips";
import { kelasJudulHalaman, kelasKartu, redup } from "@/components/ui/styles";
import { useLahanTerpilih } from "@/hooks/useLahanTerpilih";
import { api, getErrorMessage, queryKeys } from "@/lib/api";
import { formatTanggal } from "@/lib/date";
import { LABEL_AKTIVITAS, LABEL_STATUS_JADWAL, LABEL_STATUS_VALIDASI } from "@/lib/label";
import { type Aktivitas, AktivitasEnum, type StatusJadwal } from "@/lib/schemas";

type Filter = Aktivitas | "semua";

const PILIHAN_FILTER: { nilai: Filter; teks: string }[] = [
  { nilai: "semua", teks: "Semua" },
  ...AktivitasEnum.options.map((a) => ({ nilai: a, teks: LABEL_AKTIVITAS[a] })),
];

/** Ikon bentuk berbeda per status, supaya tidak hanya mengandalkan warna. */
const GAYA_STATUS: Record<StatusJadwal, { ikon: string; kelas: string }> = {
  direkomendasikan: {
    ikon: "✓",
    kelas: "border-emerald-300 bg-emerald-50 text-emerald-900",
  },
  ditunda: { ikon: "⏸", kelas: "border-amber-300 bg-amber-50 text-amber-900" },
  siaga: { ikon: "⚠", kelas: "border-red-300 bg-red-50 text-red-900" },
};

export default function JadwalPage() {
  const lahan = useLahanTerpilih();
  const { idLahan } = lahan;
  const [filter, setFilter] = useState<Filter>("semua");
  const aktivitas = filter === "semua" ? undefined : filter;

  const jadwal = useQuery({
    queryKey: queryKeys.jadwal(idLahan, aktivitas),
    queryFn: () => api.lahan.jadwal(idLahan, aktivitas),
    enabled: idLahan > 0,
  });

  const urut = useMemo(
    () => [...(jadwal.data ?? [])].sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
    [jadwal.data],
  );

  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-6">
      <header>
        <h1 className={kelasJudulHalaman}>Jadwal aktivitas</h1>
        <p className={`mt-1 text-sm ${redup}`}>
          Waktu yang disarankan untuk tanam, pupuk, semprot, dan panen berdasarkan prakiraan cuaca
          dan fase tumbuh. Jadwal ini perkiraan, bukan kepastian.
        </p>
      </header>

      <LahanGate lahan={lahan} untuk="Tambahkan lahan untuk melihat jadwalnya.">
        <FilterChips
          label="Filter jenis aktivitas"
          options={PILIHAN_FILTER}
          value={filter}
          onChange={setFilter}
        />

        {jadwal.isPending && <Skeleton lines={4} />}
        {jadwal.isError && (
          <ErrorBanner
            message={getErrorMessage(jadwal.error)}
            onRetry={() => void jadwal.refetch()}
          />
        )}

        {jadwal.isSuccess && urut.length === 0 && (
          <p
            role="status"
            className={`${kelasKartu} text-center text-sm text-stone-700 dark:text-stone-300`}
          >
            {filter === "semua"
              ? "Belum ada jadwal. Catat musim tanam agar jadwal bisa dihitung."
              : `Tidak ada jadwal ${LABEL_AKTIVITAS[filter].toLowerCase()} untuk lahan ini.`}
          </p>
        )}

        {jadwal.isSuccess && urut.length > 0 && (
          <ul className="space-y-3" aria-label="Daftar jadwal aktivitas">
            {urut.map((j) => {
              const gaya = GAYA_STATUS[j.status];
              return (
                <li key={j.id_rekomendasi}>
                  <article className={kelasKartu}>
                    <header className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-stone-800 dark:text-white">
                        {LABEL_AKTIVITAS[j.aktivitas]}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-semibold ${gaya.kelas}`}
                      >
                        <span aria-hidden="true">{gaya.ikon}</span>
                        {LABEL_STATUS_JADWAL[j.status]}
                      </span>
                      <time dateTime={j.tanggal} className={`ml-auto text-sm ${redup}`}>
                        {formatTanggal(j.tanggal)}
                      </time>
                    </header>
                    <div className="mt-3 rounded-xl bg-white p-3">
                      <ReasonList alasan={j.alasan} judul="Alasan" />
                    </div>
                    <p className={`mt-3 text-xs ${redup}`}>
                      {LABEL_STATUS_VALIDASI[j.status_validasi]}
                    </p>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </LahanGate>
    </div>
  );
}
