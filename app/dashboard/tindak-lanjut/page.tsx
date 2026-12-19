"use client";

// app/dashboard/tindak-lanjut/page.tsx
// [Should] Tindak Lanjut dan Lapor Serangan. Bagian atas: catat apa yang dilakukan untuk setiap
// hama atau penyakit berisiko sedang dan tinggi. Bagian bawah: laporkan serangan yang ditemukan.

import { useQuery } from "@tanstack/react-query";
import { LahanGate } from "@/components/LahanGate";
import { LaporSeranganForm } from "@/components/LaporSeranganForm";
import { TindakLanjutKartu } from "@/components/TindakLanjutKartu";
import { ErrorBanner, Skeleton } from "@/components/ui/AsyncUI";
import { kelasJudulHalaman, kelasKartu, redup } from "@/components/ui/styles";
import { useLahanTerpilih } from "@/hooks/useLahanTerpilih";
import { api, getErrorMessage, queryKeys } from "@/lib/api";

export default function TindakLanjutPage() {
  const lahan = useLahanTerpilih();
  const { idLahan } = lahan;

  const prediksi = useQuery({
    queryKey: queryKeys.prediksi(idLahan),
    queryFn: () => api.lahan.prediksi(idLahan),
    enabled: idLahan > 0,
  });
  const perluTindakan = [...(prediksi.data?.penyakit ?? []), ...(prediksi.data?.hama ?? [])]
    .filter((p) => p.tingkat !== "rendah")
    .sort((a, b) => b.skor - a.skor);

  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-6">
      <header>
        <h1 className={kelasJudulHalaman}>Tindak lanjut dan lapor serangan</h1>
        <p className={`mt-1 text-sm ${redup}`}>
          Catat langkah yang sudah Anda ambil, atau laporkan serangan yang Anda temukan di lahan
          supaya penyuluh bisa memantau.
        </p>
      </header>

      <LahanGate lahan={lahan} untuk="Tambahkan lahan untuk mencatat tindak lanjut.">
        <section className="space-y-3" aria-labelledby="judul-tindak">
          <h2 id="judul-tindak" className="font-semibold text-stone-800 dark:text-white">
            Rekomendasi yang perlu ditindaklanjuti
          </h2>
          {prediksi.isPending && <Skeleton lines={3} />}
          {prediksi.isError && (
            <ErrorBanner
              message={getErrorMessage(prediksi.error)}
              onRetry={() => void prediksi.refetch()}
            />
          )}
          {prediksi.isSuccess && perluTindakan.length === 0 && (
            <p
              role="status"
              className={`${kelasKartu} text-center text-sm text-stone-700 dark:text-stone-300`}
            >
              Tidak ada hama atau penyakit berisiko sedang atau tinggi saat ini.
            </p>
          )}
          {perluTindakan.map((item) => (
            <TindakLanjutKartu key={item.id_rekomendasi} item={item} />
          ))}
        </section>

        <section className={kelasKartu} aria-labelledby="judul-lapor">
          <h2 id="judul-lapor" className="mb-4 font-semibold text-stone-800 dark:text-white">
            Lapor serangan
          </h2>
          <LaporSeranganForm key={idLahan} idLahan={idLahan} />
        </section>
      </LahanGate>
    </div>
  );
}
