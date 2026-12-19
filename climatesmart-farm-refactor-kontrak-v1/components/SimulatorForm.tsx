"use client";

// components/SimulatorForm.tsx
// Formulir simulasi waktu tanam (FR-06): pilih lahan dan rencana tanggal tanam. Hanya tampilan;
// state, validasi, dan pemanggilan API tetap di halaman yang memakainya.

import type { FormEvent } from "react";
import { RENTANG_SIMULASI_HARI } from "@/lib/date";
import type { Lahan } from "@/lib/schemas";

const kelasInput =
  "mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700";

export interface SimulatorFormProps {
  /** undefined selama daftar lahan masih dimuat atau gagal dimuat. */
  lahan: Lahan[] | undefined;
  memuat: boolean;
  galatMuat: string | null;
  onMuatUlang: () => void;
  idLahan: string;
  onIdLahan: (v: string) => void;
  tanggal: string;
  onTanggal: (v: string) => void;
  tanggalMin: string;
  tanggalMaks: string;
  galatForm: string | null;
  menghitung: boolean;
  onSubmit: (e: FormEvent) => void;
}

export function SimulatorForm(p: SimulatorFormProps) {
  return (
    <form
      onSubmit={p.onSubmit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4"
      noValidate
    >
      {p.memuat && (
        <p role="status" className="text-sm text-slate-600">
          Memuat daftar lahan...
        </p>
      )}
      {p.galatMuat && (
        <div role="alert" className="text-sm text-red-800">
          {p.galatMuat}{" "}
          <button type="button" className="underline" onClick={p.onMuatUlang}>
            Muat ulang
          </button>
        </div>
      )}
      {p.lahan && p.lahan.length === 0 && (
        <p className="text-sm text-slate-700">
          Anda belum punya lahan. Tambahkan lahan terlebih dahulu untuk memakai simulasi.
        </p>
      )}

      {p.lahan && p.lahan.length > 0 && (
        <>
          <div>
            <label htmlFor="lahan" className="text-sm font-medium text-slate-900">
              Lahan
            </label>
            <select
              id="lahan"
              className={kelasInput}
              value={p.idLahan}
              onChange={(e) => p.onIdLahan(e.target.value)}
            >
              {p.lahan.map((l) => (
                <option key={l.id_lahan} value={l.id_lahan}>
                  {l.nama_lahan}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tanggal" className="text-sm font-medium text-slate-900">
              Rencana tanggal tanam
            </label>
            <input
              id="tanggal"
              type="date"
              className={kelasInput}
              value={p.tanggal}
              min={p.tanggalMin}
              max={p.tanggalMaks}
              onChange={(e) => p.onTanggal(e.target.value)}
              aria-describedby="tanggal-bantuan"
            />
            <p id="tanggal-bantuan" className="mt-1 text-xs text-slate-600">
              Bisa dipilih dari hari ini sampai {RENTANG_SIMULASI_HARI} hari ke depan.
            </p>
          </div>
          {p.galatForm && (
            <p role="alert" className="text-sm text-red-800">
              {p.galatForm}
            </p>
          )}
          <button
            type="submit"
            disabled={p.menghitung}
            className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {p.menghitung ? "Menghitung..." : "Jalankan simulasi"}
          </button>
        </>
      )}
    </form>
  );
}
