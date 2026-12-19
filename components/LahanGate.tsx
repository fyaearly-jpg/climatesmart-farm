"use client";

// components/LahanGate.tsx
// Menampilkan keadaan memuat, galat, dan "belum punya lahan" untuk daftar lahan, lalu merender
// `children` (dengan pemilih lahan di atasnya) hanya jika sudah ada lahan. Dipakai semua halaman
// petani yang bekerja per lahan.

import Link from "next/link";
import type { ReactNode } from "react";
import { kelasGalatKotak, kelasInput, kelasKartu, kelasLabel, redup } from "@/components/ui/styles";
import type { LahanTerpilih } from "@/hooks/useLahanTerpilih";
import { getErrorMessage } from "@/lib/api";

export interface LahanGateProps {
  lahan: LahanTerpilih;
  /** Teks kalimat "Anda belum punya lahan ..." untuk konteks halaman. */
  untuk: string;
  children: ReactNode;
}

export function LahanGate({ lahan, untuk, children }: LahanGateProps) {
  const { lahanQuery, idLahan, pilih } = lahan;

  if (lahanQuery.isPending) {
    return (
      <p role="status" className={`text-sm ${redup}`}>
        Memuat daftar lahan...
      </p>
    );
  }
  if (lahanQuery.isError) {
    return (
      <div role="alert" className={kelasGalatKotak}>
        <p>{getErrorMessage(lahanQuery.error)}</p>
        <button type="button" className="mt-1 underline" onClick={() => void lahanQuery.refetch()}>
          Muat ulang
        </button>
      </div>
    );
  }
  if (lahanQuery.data.length === 0) {
    return (
      <p className={`${kelasKartu} text-center text-sm text-stone-700 dark:text-stone-300`}>
        Anda belum punya lahan. {untuk}{" "}
        <Link
          href="/dashboard/lahan"
          className="font-semibold text-brand-700 underline dark:text-brand-300"
        >
          Tambah lahan
        </Link>
        .
      </p>
    );
  }

  return (
    <>
      {lahanQuery.data.length > 1 && (
        <div className="flex max-w-sm flex-col gap-1.5">
          <label htmlFor="pilih-lahan" className={kelasLabel}>
            Lahan
          </label>
          <select
            id="pilih-lahan"
            className={kelasInput}
            value={String(idLahan)}
            onChange={(e) => pilih(e.target.value)}
          >
            {lahanQuery.data.map((l) => (
              <option key={l.id_lahan} value={l.id_lahan}>
                {l.nama_lahan}
              </option>
            ))}
          </select>
        </div>
      )}
      {children}
    </>
  );
}
