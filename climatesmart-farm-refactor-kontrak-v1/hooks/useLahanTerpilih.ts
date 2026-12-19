// hooks/useLahanTerpilih.ts
// Daftar lahan milik petani + lahan yang sedang dipilih. Lahan pertama dipilih otomatis, jadi
// halaman yang hanya punya satu lahan tidak perlu menunggu pengguna memilih.
"use client";

import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, queryKeys } from "@/lib/api";
import type { Lahan } from "@/lib/schemas";

export interface LahanTerpilih {
  lahanQuery: UseQueryResult<Lahan[]>;
  /** 0 selama belum ada lahan terpilih (daftar masih dimuat atau kosong). */
  idLahan: number;
  pilih: (id: string) => void;
}

export function useLahanTerpilih(): LahanTerpilih {
  const lahanQuery = useQuery({ queryKey: queryKeys.lahan, queryFn: api.lahan.list });
  const [dipilih, setDipilih] = useState("");
  const idLahan = Number(dipilih || lahanQuery.data?.[0]?.id_lahan || 0);
  return { lahanQuery, idLahan, pilih: setDipilih };
}
