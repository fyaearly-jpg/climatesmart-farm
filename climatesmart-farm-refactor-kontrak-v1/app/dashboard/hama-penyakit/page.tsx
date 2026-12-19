"use client";

// app/dashboard/hama-penyakit/page.tsx
// Hama dan Penyakit (FR-07): tingkat risiko, faktor pemicu, dan saran pengendalian untuk lahan
// terpilih. Saran berisiko tinggi tampil setelah divalidasi penyuluh, atau berlabel "belum
// divalidasi" jika lewat 24 jam (aturan tampilan dari KONTRAK, dihitung backend).

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { GrowthTimeline } from "@/components/GrowthTimeline";
import { LahanGate } from "@/components/LahanGate";
import { PredictionCard } from "@/components/PredictionCard";
import { ReasonList } from "@/components/ReasonList";
import { RiskBadge } from "@/components/RiskBadge";
import { ErrorBanner, Skeleton } from "@/components/ui/AsyncUI";
import { kelasJudulHalaman, kelasKartu, redup } from "@/components/ui/styles";
import { useLahanTerpilih } from "@/hooks/useLahanTerpilih";
import { api, getErrorMessage, queryKeys } from "@/lib/api";
import type { PrediksiOpt } from "@/lib/schemas";

const urutSkor = <T extends PrediksiOpt>(daftar: T[]): T[] =>
  [...daftar].sort((a, b) => b.skor - a.skor);

export default function HamaPenyakitPage() {
  const lahan = useLahanTerpilih();
  const { idLahan } = lahan;

  const prediksi = useQuery({
    queryKey: queryKeys.prediksi(idLahan),
    queryFn: () => api.lahan.prediksi(idLahan),
    enabled: idLahan > 0,
  });
  const p = prediksi.data;

  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-6">
      <header>
        <h1 className={kelasJudulHalaman}>Hama dan penyakit</h1>
        <p className={`mt-1 text-sm ${redup}`}>
          Perkiraan risiko dari prakiraan cuaca dan fase tumbuh padi. Buka &quot;Lihat alasan&quot;
          pada tiap kartu untuk melihat faktor pemicunya.
        </p>
      </header>

      <LahanGate lahan={lahan} untuk="Tambahkan lahan untuk melihat risiko hama dan penyakit.">
        {prediksi.isPending && <Skeleton lines={5} />}
        {prediksi.isError && (
          <ErrorBanner
            message={getErrorMessage(prediksi.error)}
            onRetry={() => void prediksi.refetch()}
          />
        )}

        {p && (
          <>
            <section className={kelasKartu} aria-labelledby="judul-fase">
              <h2 id="judul-fase" className="font-semibold text-stone-800 dark:text-white">
                Fase tumbuh
              </h2>
              {p.fase ? (
                <GrowthTimeline
                  className="mt-3"
                  hst={p.fase.hst}
                  fase={p.fase.fase}
                  tanggalTanam={p.fase.tanggal_tanam}
                  varietas={p.fase.varietas}
                />
              ) : (
                <p className="mt-2 text-sm text-stone-700 dark:text-stone-300">
                  Belum ada musim tanam aktif, jadi risiko hama dan penyakit belum bisa dihitung per
                  fase.{" "}
                  <Link
                    href="/dashboard/musim-tanam"
                    className="font-semibold text-brand-700 underline dark:text-brand-300"
                  >
                    Catat musim tanam
                  </Link>
                  .
                </p>
              )}
            </section>

            <section className={kelasKartu} aria-labelledby="judul-cuaca">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="judul-cuaca" className="font-semibold text-stone-800 dark:text-white">
                  Risiko cuaca
                </h2>
                <RiskBadge tingkat={p.risiko_cuaca.tingkat} tampilkanPenjelasan />
              </div>
              <div className="mt-3 rounded-xl bg-white p-3">
                <ReasonList alasan={p.risiko_cuaca.alasan} />
              </div>
            </section>

            <section className="space-y-3" aria-labelledby="judul-penyakit">
              <h2 id="judul-penyakit" className="font-semibold text-stone-800 dark:text-white">
                Penyakit
              </h2>
              {p.penyakit.length === 0 && (
                <p className={`text-sm ${redup}`}>Tidak ada potensi penyakit yang terdeteksi.</p>
              )}
              {urutSkor(p.penyakit).map((item) => (
                <PredictionCard key={item.kode} item={item} />
              ))}
            </section>

            <section className="space-y-3" aria-labelledby="judul-hama">
              <h2 id="judul-hama" className="font-semibold text-stone-800 dark:text-white">
                Hama
              </h2>
              {p.hama.length === 0 && (
                <p className={`text-sm ${redup}`}>Tidak ada potensi hama yang terdeteksi.</p>
              )}
              {urutSkor(p.hama).map((item) => (
                <PredictionCard key={item.kode} item={item} />
              ))}
            </section>

            {p.musiman.length > 0 && (
              <section className={kelasKartu} aria-labelledby="judul-musiman">
                <h2 id="judul-musiman" className="font-semibold text-stone-800 dark:text-white">
                  Kewaspadaan musiman
                </h2>
                <ul className="mt-2 space-y-1 text-sm text-stone-800 dark:text-stone-200">
                  {p.musiman.map((m) => (
                    <li key={m.kode}>
                      <span className="font-medium">{m.nama}:</span> {m.pesan}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className={`text-sm ${redup}`}>
              Sudah melihat tanda serangan di lahan?{" "}
              <Link
                href="/dashboard/tindak-lanjut"
                className="font-semibold text-brand-700 underline dark:text-brand-300"
              >
                Catat tindak lanjut atau lapor serangan
              </Link>
              . Belum yakin hama atau penyakit apa?{" "}
              <Link
                href="/dashboard/kenali"
                className="font-semibold text-brand-700 underline dark:text-brand-300"
              >
                Kenali dari gejalanya
              </Link>
              .
            </p>
          </>
        )}
      </LahanGate>
    </div>
  );
}
