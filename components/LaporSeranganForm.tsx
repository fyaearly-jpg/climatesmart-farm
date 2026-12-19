"use client";

// components/LaporSeranganForm.tsx
// [Should] Petani melaporkan serangan hama atau penyakit yang ditemukan di lahan.
// POST /lahan/{id}/laporan-serangan adalah ASUMSI, lihat lib/api.ts.

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useId, useMemo, useState } from "react";
import { Field } from "@/components/ui/Field";
import {
  kelasGalatKotak,
  kelasInput,
  kelasLabel,
  kelasSuksesKotak,
  kelasTextarea,
  redup,
  tombolUtama,
} from "@/components/ui/styles";
import { api, getErrorMessage } from "@/lib/api";
import { hariIniJakarta } from "@/lib/date";
import { parseAngka } from "@/lib/form";
import { namaKode } from "@/lib/label";
import { KodeHamaEnum, KodeMusimanEnum, KodePenyakitEnum } from "@/lib/schemas";
import { type Keparahan, LaporSeranganInputSchema } from "@/lib/schemas.should";

const KODE = [...KodePenyakitEnum.options, ...KodeHamaEnum.options, ...KodeMusimanEnum.options];
const KEPARAHAN: { nilai: Keparahan; teks: string }[] = [
  { nilai: "ringan", teks: "Ringan" },
  { nilai: "sedang", teks: "Sedang" },
  { nilai: "berat", teks: "Berat" },
];

type Galat = Partial<Record<"kode" | "tanggal" | "keparahan" | "luas" | "catatan", string>>;

export function LaporSeranganForm({ idLahan }: { idLahan: number }) {
  const uid = useId();
  const queryClient = useQueryClient();
  const hariIni = useMemo(() => hariIniJakarta(), []);
  const [kode, setKode] = useState<string>(KODE[0] ?? "blas");
  const [tanggal, setTanggal] = useState(hariIni);
  const [keparahan, setKeparahan] = useState<Keparahan | "">("");
  const [luas, setLuas] = useState("");
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<Galat>({});

  const lapor = useMutation({
    mutationFn: (v: Parameters<typeof api.tindakLanjut.laporSerangan>[1]) =>
      api.tindakLanjut.laporSerangan(idLahan, v),
    onSuccess: () => {
      setKeparahan("");
      setLuas("");
      setCatatan("");
      void queryClient.invalidateQueries({ queryKey: ["lahan", idLahan, "riwayat"] });
    },
  });

  function kirim(e: FormEvent) {
    e.preventDefault();
    lapor.reset();
    const parsed = LaporSeranganInputSchema.safeParse({
      kode,
      tanggal_ditemukan: tanggal,
      keparahan: keparahan || undefined,
      luas_terdampak_persen: luas.trim() === "" ? undefined : parseAngka(luas),
      catatan: catatan.trim() || undefined,
    });
    const baru: Galat = {};
    if (tanggal > hariIni) baru.tanggal = "Tanggal ditemukan tidak boleh di masa depan.";
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const k = issue.path[0];
        if (k === "kode") baru.kode ??= "Pilih hama atau penyakit.";
        else if (k === "tanggal_ditemukan") baru.tanggal ??= issue.message;
        else if (k === "keparahan") baru.keparahan ??= "Pilih tingkat keparahan.";
        else if (k === "luas_terdampak_persen") baru.luas ??= issue.message;
        else if (k === "catatan") baru.catatan ??= issue.message;
      }
    }
    setGalat(baru);
    if (!parsed.success || Object.keys(baru).length > 0) return;
    lapor.mutate(parsed.data);
  }

  return (
    <form onSubmit={kirim} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-kode`} className={kelasLabel}>
          Hama atau penyakit
        </label>
        <select
          id={`${uid}-kode`}
          className={kelasInput}
          value={kode}
          onChange={(e) => setKode(e.target.value)}
          aria-invalid={Boolean(galat.kode)}
        >
          {KODE.map((k) => (
            <option key={k} value={k}>
              {namaKode(k)}
            </option>
          ))}
        </select>
        {galat.kode && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {galat.kode}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-tanggal`} className={kelasLabel}>
          Tanggal ditemukan
        </label>
        <input
          id={`${uid}-tanggal`}
          type="date"
          className={kelasInput}
          value={tanggal}
          max={hariIni}
          onChange={(e) => setTanggal(e.target.value)}
          aria-invalid={Boolean(galat.tanggal)}
        />
        {galat.tanggal && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {galat.tanggal}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-2 border-0 p-0">
        <legend className={kelasLabel}>Tingkat keparahan</legend>
        <div className="flex flex-wrap gap-4">
          {KEPARAHAN.map((k) => (
            <label key={k.nilai} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name={`${uid}-keparahan`}
                value={k.nilai}
                checked={keparahan === k.nilai}
                onChange={() => setKeparahan(k.nilai)}
              />
              <span className="text-stone-800 dark:text-stone-100">{k.teks}</span>
            </label>
          ))}
        </div>
        {galat.keparahan && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {galat.keparahan}
          </p>
        )}
      </fieldset>

      <Field
        id={`${uid}-luas`}
        label="Perkiraan luas terdampak, persen (opsional)"
        value={luas}
        onChange={setLuas}
        galat={galat.luas}
        inputMode="decimal"
        placeholder="Contoh: 15"
        hint="Perkiraan kasar bagian lahan yang terserang, 0 sampai 100."
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-catatan`} className={kelasLabel}>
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
        {galat.catatan && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {galat.catatan}
          </p>
        )}
      </div>

      {lapor.isError && (
        <p role="alert" className={kelasGalatKotak}>
          {getErrorMessage(lapor.error)}
        </p>
      )}
      {lapor.isSuccess && (
        <p role="status" className={kelasSuksesKotak}>
          Laporan serangan tersimpan. Terima kasih, data ini membantu penyuluh memantau lahan.
        </p>
      )}
      <div>
        <button type="submit" disabled={lapor.isPending} className={tombolUtama}>
          {lapor.isPending ? "Mengirim..." : "Kirim laporan"}
        </button>
      </div>
    </form>
  );
}
