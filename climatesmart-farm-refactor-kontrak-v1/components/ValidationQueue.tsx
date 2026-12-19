"use client";

// components/ValidationQueue.tsx
// Daftar antrean validasi untuk penyuluh (FR-16) beserta dialog koreksi. Urutan antrean sudah
// ditentukan backend (tingkat, sisa waktu, fase rentan); komponen ini tidak mengurutkan ulang.
// Setiap kartu punya tombol Setujui, Ubah, dan Tolak yang membuka dialog dengan pilihan awal itu.

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { ValidationQueueCard } from "@/components/ValidationQueueCard";
import { api, getErrorMessage, queryKeys } from "@/lib/api";
import { LABEL_TINGKAT } from "@/lib/label";
import {
  type AksiKoreksi,
  type AntreanValidasiItem,
  type KoreksiHasil,
  KoreksiInputSchema,
  type Tingkat,
  TingkatEnum,
} from "@/lib/schemas";

const PILIHAN_AKSI: { nilai: AksiKoreksi; judul: string; bantuan: string }[] = [
  { nilai: "setujui", judul: "Setujui", bantuan: "Saran dikirim ke petani apa adanya." },
  {
    nilai: "ubah",
    judul: "Ubah",
    bantuan: "Tentukan tingkat dan saran baru, lalu kirim ke petani.",
  },
  { nilai: "tolak", judul: "Tolak", bantuan: "Tidak ada saran yang dikirim ke petani." },
];

const kelasInput =
  "mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700";

interface Pilihan {
  item: AntreanValidasiItem;
  aksi: AksiKoreksi;
}

export interface ValidationQueueProps {
  items: AntreanValidasiItem[];
  /** `dataUpdatedAt` dari useQuery: kapan antrean ini terakhir diterima. */
  diterimaPada: number;
  /** Dipanggil saat penyuluh mulai meninjau (mis. untuk menghapus pesan sukses sebelumnya). */
  onMulai?: () => void;
  onSelesai: (hasil: KoreksiHasil) => void;
}

export function ValidationQueue({ items, diterimaPada, onMulai, onSelesai }: ValidationQueueProps) {
  const [pilihan, setPilihan] = useState<Pilihan | null>(null);

  return (
    <>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id_rekomendasi}>
            <ValidationQueueCard
              item={item}
              diterimaPada={diterimaPada}
              onTinjau={(i, aksi) => {
                onMulai?.();
                setPilihan({ item: i, aksi });
              }}
            />
          </li>
        ))}
      </ul>

      <KoreksiDialog
        pilihan={pilihan}
        onTutup={() => setPilihan(null)}
        onSelesai={(hasil) => {
          setPilihan(null);
          onSelesai(hasil);
        }}
      />
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Dialog koreksi                                                       */
/* -------------------------------------------------------------------- */

interface KoreksiDialogProps {
  pilihan: Pilihan | null;
  onTutup: () => void;
  onSelesai: (hasil: KoreksiHasil) => void;
}

function KoreksiDialog({ pilihan, onTutup, onSelesai }: KoreksiDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const item = pilihan?.item ?? null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // jsdom (lingkungan Vitest) belum punya showModal/close, jadi sediakan fallback atribut `open`.
    if (item && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (!item && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [item]);

  return (
    <dialog
      ref={ref}
      onClose={onTutup}
      aria-labelledby="koreksi-judul"
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 text-slate-900 backdrop:bg-slate-900/50"
    >
      {/* key: state formulir ikut di-reset setiap kali rekomendasi yang ditinjau berganti */}
      {pilihan && (
        <KoreksiForm
          key={`${pilihan.item.id_rekomendasi}-${pilihan.aksi}`}
          item={pilihan.item}
          aksiAwal={pilihan.aksi}
          onBatal={onTutup}
          onSelesai={onSelesai}
        />
      )}
    </dialog>
  );
}

function KoreksiForm({
  item,
  aksiAwal,
  onBatal,
  onSelesai,
}: {
  item: AntreanValidasiItem;
  aksiAwal: AksiKoreksi;
  onBatal: () => void;
  onSelesai: (hasil: KoreksiHasil) => void;
}) {
  const queryClient = useQueryClient();
  const [aksi, setAksi] = useState<AksiKoreksi>(aksiAwal);
  const [tingkat, setTingkat] = useState<Tingkat>(item.tingkat);
  const [saranTeks, setSaranTeks] = useState(item.saran_diajukan.join("\n"));
  const [catatan, setCatatan] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const koreksi = useMutation({
    mutationFn: (input: Parameters<typeof api.validasi.koreksi>[1]) =>
      api.validasi.koreksi(item.id_rekomendasi, input),
    onSuccess: (hasil) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.antreanValidasi });
      onSelesai(hasil);
    },
  });

  function kirim(e: FormEvent) {
    e.preventDefault();
    const catatanBersih = catatan.trim() || undefined;
    const kandidat =
      aksi === "ubah"
        ? {
            aksi,
            tingkat,
            saran: saranTeks
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
            catatan: catatanBersih,
          }
        : { aksi, catatan: catatanBersih };

    const parsed = KoreksiInputSchema.safeParse(kandidat);
    if (!parsed.success) {
      const peta: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const kunci = String(issue.path[0] ?? "form");
        peta[kunci] ??= issue.message;
      }
      setErrors(peta);
      return;
    }
    setErrors({});
    koreksi.mutate(parsed.data);
  }

  return (
    <form onSubmit={kirim} className="space-y-4 p-5" noValidate>
      <header>
        <h2 id="koreksi-judul" className="text-lg font-semibold text-slate-900">
          Koreksi {item.nama}
        </h2>
        <p className="text-sm text-slate-700">
          {item.lahan.nama_lahan}, milik {item.lahan.pemilik}. Risiko dari sistem:{" "}
          {LABEL_TINGKAT[item.tingkat].toLowerCase()}.
        </p>
      </header>

      <fieldset>
        <legend className="text-sm font-medium text-slate-900">Keputusan</legend>
        <div className="mt-1 space-y-2">
          {PILIHAN_AKSI.map((p) => (
            <label key={p.nilai} className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="radio"
                name="aksi"
                value={p.nilai}
                checked={aksi === p.nilai}
                onChange={() => setAksi(p.nilai)}
                className="mt-0.5"
              />
              <span>
                <span className="font-medium text-slate-900">{p.judul}</span>
                <span className="block text-slate-600">{p.bantuan}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {aksi === "ubah" && (
        <>
          <div>
            <label htmlFor="tingkat" className="text-sm font-medium text-slate-900">
              Tingkat risiko baru
            </label>
            <select
              id="tingkat"
              className={kelasInput}
              value={tingkat}
              onChange={(e) => setTingkat(TingkatEnum.parse(e.target.value))}
            >
              {TingkatEnum.options.map((t) => (
                <option key={t} value={t}>
                  {LABEL_TINGKAT[t]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="saran" className="text-sm font-medium text-slate-900">
              Saran baru untuk petani
            </label>
            <textarea
              id="saran"
              rows={4}
              className={kelasInput}
              value={saranTeks}
              onChange={(e) => setSaranTeks(e.target.value)}
              aria-invalid={errors.saran ? true : undefined}
              aria-describedby={errors.saran ? "saran-error" : "saran-bantuan"}
            />
            <p id="saran-bantuan" className="mt-1 text-xs text-slate-600">
              Satu saran per baris.
            </p>
            {errors.saran && (
              <p id="saran-error" role="alert" className="mt-1 text-sm text-red-800">
                {errors.saran}
              </p>
            )}
          </div>
        </>
      )}

      <div>
        <label htmlFor="catatan" className="text-sm font-medium text-slate-900">
          Catatan untuk petani (opsional)
        </label>
        <textarea
          id="catatan"
          rows={2}
          maxLength={120}
          className={kelasInput}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          aria-invalid={errors.catatan ? true : undefined}
          aria-describedby="catatan-bantuan"
        />
        <p id="catatan-bantuan" className="mt-1 text-xs text-slate-600">
          {catatan.length}/120 karakter
        </p>
        {errors.catatan && (
          <p role="alert" className="mt-1 text-sm text-red-800">
            {errors.catatan}
          </p>
        )}
      </div>

      {koreksi.isError && (
        <p
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900"
        >
          {getErrorMessage(koreksi.error)}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onBatal}
          className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={koreksi.isPending}
          className="rounded-full bg-gradient-to-br from-brand-500 to-brand-700 px-5 py-2 text-sm font-semibold text-white shadow disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          {koreksi.isPending ? "Menyimpan..." : "Simpan koreksi"}
        </button>
      </div>
    </form>
  );
}
