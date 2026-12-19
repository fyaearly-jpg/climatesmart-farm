"use client";

// app/dashboard/kenali/page.tsx
// [Should] Kenali Hama dan Penyakit: katalog gejala dan pengendalian, plus cek gejala.
// GET /katalog/hama-penyakit adalah ASUMSI, lihat lib/api.ts. Pencocokan gejala dilakukan di
// browser dan hanya indikasi awal, bukan diagnosis.

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ErrorBanner, Skeleton } from "@/components/ui/AsyncUI";
import { FilterChips } from "@/components/ui/FilterChips";
import {
  kelasInput,
  kelasJudulHalaman,
  kelasKartu,
  kelasLabel,
  redup,
} from "@/components/ui/styles";
import { api, getErrorMessage, queryKeys } from "@/lib/api";
import { cocokkanGejala, daftarGejala } from "@/lib/gejala";
import type { KatalogItem } from "@/lib/schemas.should";

type Jenis = "semua" | KatalogItem["jenis"];
const JENIS: { nilai: Jenis; teks: string }[] = [
  { nilai: "semua", teks: "Semua" },
  { nilai: "penyakit", teks: "Penyakit" },
  { nilai: "hama", teks: "Hama" },
  { nilai: "musiman", teks: "Musiman" },
];
const LABEL_JENIS = { penyakit: "Penyakit", hama: "Hama", musiman: "Musiman" } as const;

function Daftar({ judul, isi }: { judul: string; isi: string[] }) {
  if (isi.length === 0) return null;
  return (
    <div className="mt-3">
      <h4 className="text-sm font-medium text-stone-800 dark:text-stone-100">{judul}</h4>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-stone-700 dark:text-stone-300">
        {isi.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

export default function KenaliPage() {
  const katalog = useQuery({ queryKey: queryKeys.katalog, queryFn: api.katalog.list });
  const [jenis, setJenis] = useState<Jenis>("semua");
  const [cari, setCari] = useState("");
  const [terpilih, setTerpilih] = useState<string[]>([]);
  const [sudahCek, setSudahCek] = useState(false);

  const semuaGejala = useMemo(() => daftarGejala(katalog.data ?? []), [katalog.data]);
  const hasil = useMemo(
    () => (sudahCek ? cocokkanGejala(katalog.data ?? [], terpilih) : []),
    [sudahCek, katalog.data, terpilih],
  );
  const tampil = (katalog.data ?? []).filter(
    (k) =>
      (jenis === "semua" || k.jenis === jenis) &&
      (cari.trim() === "" || k.nama.toLowerCase().includes(cari.trim().toLowerCase())),
  );

  function ubahGejala(g: string) {
    setSudahCek(false);
    setTerpilih((t) => (t.includes(g) ? t.filter((x) => x !== g) : [...t, g]));
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-6">
      <header>
        <h1 className={kelasJudulHalaman}>Kenali hama dan penyakit</h1>
        <p className={`mt-1 text-sm ${redup}`}>
          Pelajari ciri, pemicu, dan cara pengendalian hama serta penyakit padi. Gunakan cek gejala
          bila Anda menemukan tanda aneh di tanaman.
        </p>
      </header>

      {katalog.isPending && <Skeleton lines={5} />}
      {katalog.isError && (
        <ErrorBanner
          message={getErrorMessage(katalog.error)}
          onRetry={() => void katalog.refetch()}
        />
      )}

      {katalog.isSuccess && (
        <>
          <section className={kelasKartu} aria-labelledby="judul-cek">
            <h2 id="judul-cek" className="font-semibold text-stone-800 dark:text-white">
              Cek gejala
            </h2>
            <p className={`mt-1 text-sm ${redup}`}>Centang gejala yang Anda lihat di lahan.</p>
            {semuaGejala.length === 0 ? (
              <p className={`mt-3 text-sm ${redup}`}>Katalog belum memuat daftar gejala.</p>
            ) : (
              <fieldset className="mt-3 grid gap-2 border-0 p-0 sm:grid-cols-2">
                <legend className="sr-only">Gejala yang terlihat</legend>
                {semuaGejala.map((g) => (
                  <label key={g} className="flex cursor-pointer items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={terpilih.includes(g)}
                      onChange={() => ubahGejala(g)}
                      className="mt-0.5"
                    />
                    <span className="text-stone-800 dark:text-stone-100">{g}</span>
                  </label>
                ))}
              </fieldset>
            )}
            <button
              type="button"
              disabled={terpilih.length === 0}
              onClick={() => setSudahCek(true)}
              className="mt-4 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              Cocokkan gejala
            </button>

            <div aria-live="polite" className="mt-4">
              {sudahCek && hasil.length === 0 && (
                <p role="status" className="text-sm text-stone-700 dark:text-stone-300">
                  Tidak ada hama atau penyakit di katalog yang cocok dengan gejala itu. Tanyakan ke
                  penyuluh.
                </p>
              )}
              {hasil.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-stone-800 dark:text-white">
                    Kemungkinan yang cocok
                  </h3>
                  <ol className="mt-2 space-y-2">
                    {hasil.map((h) => (
                      <li
                        key={h.item.kode}
                        className="rounded-xl border border-stone-200 bg-white p-3 text-sm dark:border-white/10"
                      >
                        <span className="font-semibold text-stone-900">{h.item.nama}</span>{" "}
                        <span className="text-stone-600">
                          ({LABEL_JENIS[h.item.jenis]}): {h.cocok.length} dari{" "}
                          {h.item.gejala.length} gejala cocok
                        </span>
                      </li>
                    ))}
                  </ol>
                  <p className={`mt-3 text-xs ${redup}`}>
                    Ini indikasi awal dari katalog, bukan diagnosis. Pastikan dengan melihat
                    langsung tanaman atau tanyakan ke penyuluh sebelum mengambil tindakan.
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="space-y-3" aria-labelledby="judul-katalog">
            <h2 id="judul-katalog" className="font-semibold text-stone-800 dark:text-white">
              Katalog
            </h2>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex min-w-48 flex-1 flex-col gap-1.5">
                <label htmlFor="cari-katalog" className={kelasLabel}>
                  Cari nama
                </label>
                <input
                  id="cari-katalog"
                  type="search"
                  className={kelasInput}
                  value={cari}
                  placeholder="Contoh: blas"
                  onChange={(e) => setCari(e.target.value)}
                />
              </div>
              <FilterChips label="Filter jenis" options={JENIS} value={jenis} onChange={setJenis} />
            </div>

            {tampil.length === 0 && (
              <p role="status" className={`text-sm ${redup}`}>
                Tidak ada yang cocok dengan pencarian.
              </p>
            )}
            <ul className="space-y-3">
              {tampil.map((k) => (
                <li key={k.kode}>
                  <details className={`${kelasKartu} group`}>
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2">
                      <span className="font-semibold text-stone-800 dark:text-white">{k.nama}</span>
                      <span className="rounded-full border border-stone-300 px-2 py-0.5 text-xs font-semibold text-stone-600 dark:border-white/20 dark:text-stone-300">
                        {LABEL_JENIS[k.jenis]}
                      </span>
                      <span className="ml-auto text-sm font-semibold text-brand-700 group-open:hidden dark:text-brand-300">
                        Lihat detail
                      </span>
                      <span className="ml-auto hidden text-sm font-semibold text-brand-700 group-open:inline dark:text-brand-300">
                        Tutup
                      </span>
                    </summary>
                    <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">{k.ringkasan}</p>
                    <Daftar judul="Gejala" isi={k.gejala} />
                    <Daftar judul="Pemicu" isi={k.pemicu} />
                    <Daftar judul="Pengendalian" isi={k.pengendalian} />
                  </details>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
