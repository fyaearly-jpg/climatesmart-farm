"use client";

// app/dashboard/riwayat/page.tsx
// [Should] Riwayat dan grafik tren skor risiko hama dan penyakit untuk lahan terpilih.
// Endpoint GET /lahan/{id}/riwayat adalah ASUMSI, lihat lib/api.ts.

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LahanGate } from "@/components/LahanGate";
import { RiskChart } from "@/components/RiskChart";
import { RiwayatLaporan } from "@/components/RiwayatLaporan";
import { ErrorBanner, Skeleton } from "@/components/ui/AsyncUI";
import { FilterChips } from "@/components/ui/FilterChips";
import { kelasJudulHalaman, kelasKartu, redup } from "@/components/ui/styles";
import { useLahanTerpilih } from "@/hooks/useLahanTerpilih";
import { api, getErrorMessage, queryKeys } from "@/lib/api";

const RENTANG = [
  { nilai: "14", teks: "14 hari" },
  { nilai: "30", teks: "30 hari" },
  { nilai: "60", teks: "60 hari" },
];

export default function RiwayatPage() {
  const lahan = useLahanTerpilih();
  const { idLahan } = lahan;
  const [hari, setHari] = useState("30");

  const riwayat = useQuery({
    queryKey: queryKeys.riwayat(idLahan, Number(hari)),
    queryFn: () => api.riwayat.lahan(idLahan, Number(hari)),
    enabled: idLahan > 0,
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-6">
      <header>
        <h1 className={kelasJudulHalaman}>Riwayat dan tren</h1>
        <p className={`mt-1 text-sm ${redup}`}>
          Perkembangan skor risiko hama dan penyakit di lahan Anda dari waktu ke waktu, beserta
          laporan serangan yang pernah Anda catat.
        </p>
      </header>

      <LahanGate lahan={lahan} untuk="Tambahkan lahan untuk melihat riwayatnya.">
        <FilterChips label="Rentang waktu" options={RENTANG} value={hari} onChange={setHari} />

        {riwayat.isPending && <Skeleton lines={5} />}
        {riwayat.isError && (
          <ErrorBanner
            message={getErrorMessage(riwayat.error)}
            onRetry={() => void riwayat.refetch()}
          />
        )}

        {riwayat.isSuccess && (
          <>
            <section className={kelasKartu} aria-labelledby="judul-tren">
              <h2 id="judul-tren" className="mb-3 font-semibold text-stone-800 dark:text-white">
                Tren skor risiko
              </h2>
              <RiskChart titik={riwayat.data.titik} />
            </section>
            <RiwayatLaporan laporan={riwayat.data.laporan} koreksi={riwayat.data.koreksi} />
          </>
        )}
      </LahanGate>
    </div>
  );
}
