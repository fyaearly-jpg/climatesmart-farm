"use client";

// app/dashboard/monitoring/[idLahan]/page.tsx
// [Should] Riwayat per lahan binaan untuk penyuluh: tren skor risiko, laporan serangan petani,
// dan koreksi penyuluh. GET /lahan/{id}/riwayat adalah ASUMSI (sama dengan halaman petani).

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { RiskChart } from "@/components/RiskChart";
import { RiwayatLaporan } from "@/components/RiwayatLaporan";
import { ErrorBanner, Skeleton } from "@/components/ui/AsyncUI";
import { FilterChips } from "@/components/ui/FilterChips";
import { kelasJudulHalaman, kelasKartu, redup } from "@/components/ui/styles";
import { api, getErrorMessage, queryKeys } from "@/lib/api";

const RENTANG = [
  { nilai: "14", teks: "14 hari" },
  { nilai: "30", teks: "30 hari" },
  { nilai: "60", teks: "60 hari" },
];

export default function RiwayatBinaanPage() {
  const params = useParams<{ idLahan: string }>();
  const idLahan = Number(params.idLahan);
  const valid = Number.isInteger(idLahan) && idLahan > 0;
  const [hari, setHari] = useState("30");

  const lahanBinaan = useQuery({
    queryKey: queryKeys.lahanBinaan,
    queryFn: api.monitoring.lahanBinaan,
  });
  const lahan = lahanBinaan.data?.find((l) => l.id_lahan === idLahan);

  const riwayat = useQuery({
    queryKey: queryKeys.riwayat(idLahan, Number(hari)),
    queryFn: () => api.riwayat.lahan(idLahan, Number(hari)),
    enabled: valid,
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-6">
      <Link
        href="/dashboard/monitoring"
        className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"
      >
        ← Kembali ke monitoring
      </Link>
      <header>
        <h1 className={kelasJudulHalaman}>Riwayat {lahan?.nama_lahan ?? "lahan binaan"}</h1>
        <p className={`mt-1 text-sm ${redup}`}>
          {lahan ? `Milik ${lahan.pemilik}. ` : ""}Tren skor risiko, laporan serangan petani, dan
          koreksi Anda sebelumnya.
        </p>
      </header>

      {!valid && <ErrorBanner message="Nomor lahan pada alamat halaman tidak valid." />}

      {valid && (
        <>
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
        </>
      )}
    </div>
  );
}
