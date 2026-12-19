"use client";

// components/TindakLanjutKartu.tsx
// [Should] Satu rekomendasi hama atau penyakit beserta pilihan tindak lanjut petani.
// POST /rekomendasi/{id}/tindak-lanjut adalah ASUMSI, lihat lib/api.ts.

import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useId, useState } from "react";
import { RiskBadge } from "@/components/RiskBadge";
import {
  kelasGalatKotak,
  kelasKartu,
  kelasSuksesKotak,
  kelasTextarea,
  redup,
  tombolUtama,
} from "@/components/ui/styles";
import { api, getErrorMessage } from "@/lib/api";
import type { PrediksiOpt } from "@/lib/schemas";
import { type Tindakan, TindakLanjutInputSchema } from "@/lib/schemas.should";

const PILIHAN: { nilai: Tindakan; teks: string; bantuan: string }[] = [
  {
    nilai: "sudah_dilakukan",
    teks: "Sudah saya lakukan",
    bantuan: "Saran sudah diterapkan di lahan.",
  },
  { nilai: "ditunda", teks: "Ditunda dulu", bantuan: "Akan dilakukan nanti." },
  { nilai: "tidak_dilakukan", teks: "Tidak saya lakukan", bantuan: "Tidak diterapkan di lahan." },
];

export function TindakLanjutKartu({ item }: { item: PrediksiOpt }) {
  const uid = useId();
  const [tindakan, setTindakan] = useState<Tindakan | null>(null);
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  const catat = useMutation({
    mutationFn: (v: { tindakan: Tindakan; catatan?: string | undefined }) =>
      api.tindakLanjut.catat(item.id_rekomendasi, v),
  });

  function kirim(e: FormEvent) {
    e.preventDefault();
    catat.reset();
    if (!tindakan) {
      setGalat("Pilih salah satu tindakan.");
      return;
    }
    const parsed = TindakLanjutInputSchema.safeParse({
      tindakan,
      catatan: catatan.trim() || undefined,
    });
    if (!parsed.success) {
      setGalat(parsed.error.issues[0]?.message ?? "Isian tidak valid.");
      return;
    }
    setGalat(null);
    catat.mutate(parsed.data);
  }

  return (
    <article className={kelasKartu}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-stone-800 dark:text-white">{item.nama}</h3>
        <RiskBadge tingkat={item.tingkat} />
      </header>
      <form onSubmit={kirim} noValidate className="mt-3 flex flex-col gap-3">
        <fieldset className="flex flex-col gap-2 border-0 p-0">
          <legend className="text-sm font-medium text-stone-700 dark:text-stone-200">
            Apa yang Anda lakukan untuk {item.nama.toLowerCase()}?
          </legend>
          {PILIHAN.map((p) => (
            <label key={p.nilai} className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="radio"
                name={`${uid}-tindakan`}
                value={p.nilai}
                checked={tindakan === p.nilai}
                onChange={() => setTindakan(p.nilai)}
                className="mt-0.5"
              />
              <span>
                <span className="font-medium text-stone-800 dark:text-stone-100">{p.teks}</span>
                <span className={`block ${redup}`}>{p.bantuan}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${uid}-catatan`}
            className="text-sm font-medium text-stone-700 dark:text-stone-200"
          >
            Catatan (opsional)
          </label>
          <textarea
            id={`${uid}-catatan`}
            rows={2}
            maxLength={120}
            className={kelasTextarea}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
          />
          <p className={`text-xs ${redup}`}>{catatan.length}/120 karakter</p>
        </div>
        {galat && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {galat}
          </p>
        )}
        {catat.isError && (
          <p role="alert" className={kelasGalatKotak}>
            {getErrorMessage(catat.error)}
          </p>
        )}
        {catat.isSuccess && (
          <p role="status" className={kelasSuksesKotak}>
            Tindak lanjut untuk {item.nama} tercatat.
          </p>
        )}
        <div>
          <button type="submit" disabled={catat.isPending} className={tombolUtama}>
            {catat.isPending ? "Menyimpan..." : "Catat tindak lanjut"}
          </button>
        </div>
      </form>
    </article>
  );
}
