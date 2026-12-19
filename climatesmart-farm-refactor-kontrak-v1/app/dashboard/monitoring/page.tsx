"use client";

// app/dashboard/monitoring/page.tsx
// [Should] Monitoring Lahan Binaan untuk penyuluh: ringkasan risiko tertinggi, fase, dan jumlah
// rekomendasi yang menunggu validasi per lahan. GET /monitoring/lahan-binaan adalah ASUMSI.

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { RiskBadge } from "@/components/RiskBadge";
import { ErrorBanner, Skeleton } from "@/components/ui/AsyncUI";
import { FilterChips } from "@/components/ui/FilterChips";
import { kelasJudulHalaman, kelasKartu, redup } from "@/components/ui/styles";
import { api, getErrorMessage, queryKeys } from "@/lib/api";
import { formatTanggal } from "@/lib/date";
import type { Fase, Tingkat } from "@/lib/schemas";

type Filter = Tingkat | "semua";
const FILTER: { nilai: Filter; teks: string }[] = [
  { nilai: "semua", teks: "Semua" },
  { nilai: "tinggi", teks: "Risiko tinggi" },
  { nilai: "sedang", teks: "Risiko sedang" },
  { nilai: "rendah", teks: "Risiko rendah" },
];
const LABEL_FASE: Record<Fase, string> = {
  awal: "Awal",
  vegetatif: "Vegetatif",
  generatif: "Generatif",
};
const URUT: Record<Tingkat, number> = { tinggi: 0, sedang: 1, rendah: 2 };

export default function MonitoringPage() {
  const [filter, setFilter] = useState<Filter>("semua");
  const lahan = useQuery({ queryKey: queryKeys.lahanBinaan, queryFn: api.monitoring.lahanBinaan });

  const tampil = (lahan.data ?? [])
    .filter((l) => filter === "semua" || l.tingkat_tertinggi === filter)
    .sort(
      (a, b) =>
        (a.tingkat_tertinggi ? URUT[a.tingkat_tertinggi] : 3) -
          (b.tingkat_tertinggi ? URUT[b.tingkat_tertinggi] : 3) ||
        b.menunggu_validasi - a.menunggu_validasi,
    );

  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-6">
      <header>
        <h1 className={kelasJudulHalaman}>Monitoring lahan binaan</h1>
        <p className={`mt-1 text-sm ${redup}`}>
          Kondisi risiko terbaru di lahan yang Anda dampingi, dari yang paling berisiko.
        </p>
      </header>

      <FilterChips
        label="Filter tingkat risiko"
        options={FILTER}
        value={filter}
        onChange={setFilter}
      />

      {lahan.isPending && <Skeleton lines={4} />}
      {lahan.isError && (
        <ErrorBanner message={getErrorMessage(lahan.error)} onRetry={() => void lahan.refetch()} />
      )}
      {lahan.isSuccess && tampil.length === 0 && (
        <p
          role="status"
          className={`${kelasKartu} text-center text-sm text-stone-700 dark:text-stone-300`}
        >
          {lahan.data.length === 0
            ? "Belum ada lahan binaan. Admin menentukan lahan binaan saat menyetujui akun Anda."
            : "Tidak ada lahan binaan dengan tingkat risiko itu."}
        </p>
      )}

      {tampil.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {tampil.map((l) => (
            <li key={l.id_lahan}>
              <article className={kelasKartu}>
                <header className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-stone-800 dark:text-white">{l.nama_lahan}</h2>
                    <p className={`text-sm ${redup}`}>Milik {l.pemilik}</p>
                  </div>
                  {l.tingkat_tertinggi ? (
                    <RiskBadge tingkat={l.tingkat_tertinggi} />
                  ) : (
                    <span className="rounded-md border border-stone-300 px-2 py-1 text-sm text-stone-600 dark:text-stone-300">
                      Belum ada data risiko
                    </span>
                  )}
                </header>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className={redup}>Fase</dt>
                    <dd className="font-medium text-stone-800 dark:text-stone-100">
                      {l.fase && l.hst !== null
                        ? `${LABEL_FASE[l.fase]}, ${l.hst} HST`
                        : "Belum tanam"}
                    </dd>
                  </div>
                  <div>
                    <dt className={redup}>Menunggu validasi</dt>
                    <dd className="font-medium text-stone-800 dark:text-stone-100">
                      {l.menunggu_validasi}
                    </dd>
                  </div>
                </dl>
                {l.diperbarui && (
                  <p className={`mt-2 text-xs ${redup}`}>
                    Diperbarui {formatTanggal(l.diperbarui.slice(0, 10))}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/dashboard/monitoring/${l.id_lahan}`}
                    aria-label={`Lihat riwayat ${l.nama_lahan}`}
                    className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 dark:border-white/20 dark:text-stone-200 dark:hover:bg-white/10"
                  >
                    Lihat riwayat
                  </Link>
                  {l.menunggu_validasi > 0 && (
                    <Link
                      href="/dashboard/validasi"
                      className="rounded-full bg-gradient-to-br from-brand-500 to-brand-700 px-4 py-2 text-sm font-semibold text-white shadow"
                    >
                      Buka antrean
                    </Link>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
