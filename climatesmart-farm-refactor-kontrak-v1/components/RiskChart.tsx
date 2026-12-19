"use client";

// components/RiskChart.tsx
// Grafik tren skor risiko (0 sampai 100%) per hama atau penyakit. Garis dibedakan dengan warna
// DAN pola garis (NFR-01, tidak mengandalkan warna saja). Tabel data tersembunyi di bawahnya
// menjadi alternatif untuk pembaca layar.

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatTanggalPendek } from "@/lib/date";
import { namaKode } from "@/lib/label";
import type { TitikRiwayat } from "@/lib/schemas.should";

const GAYA_GARIS = [
  { warna: "#1f6d47", pola: undefined },
  { warna: "#c14a35", pola: "6 4" },
  { warna: "#3e7ea8", pola: "2 3" },
  { warna: "#d98a34", pola: "10 3 2 3" },
] as const;

export interface RiskChartProps {
  titik: TitikRiwayat[];
  className?: string;
}

export function RiskChart({ titik, className = "" }: RiskChartProps) {
  const kode = Array.from(new Set(titik.flatMap((t) => Object.keys(t.skor)))).sort();
  const data = titik.map((t) => ({
    tanggal: t.tanggal,
    ...Object.fromEntries(
      kode.map((k) => [k, t.skor[k] === undefined ? null : Math.round(t.skor[k] * 100)]),
    ),
  }));

  if (titik.length === 0 || kode.length === 0) {
    return (
      <p
        role="status"
        className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400"
      >
        Belum ada data riwayat untuk ditampilkan.
      </p>
    );
  }

  return (
    <figure className={`min-w-0 ${className}`}>
      <div
        className="h-72 w-full"
        role="img"
        aria-label="Grafik garis tren skor risiko hama dan penyakit"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#d6d3d1" />
            <XAxis
              dataKey="tanggal"
              tickFormatter={formatTanggalPendek}
              tick={{ fontSize: 12 }}
              minTickGap={24}
            />
            <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
            <Tooltip
              labelFormatter={(l) => formatTanggalPendek(String(l))}
              formatter={(nilai, nama) => [`${nilai}%`, namaKode(String(nama))]}
            />
            <Legend formatter={(v) => namaKode(String(v))} />
            {kode.map((k, i) => {
              const gaya = GAYA_GARIS[i % GAYA_GARIS.length] ?? GAYA_GARIS[0];
              return (
                <Line
                  key={k}
                  type="monotone"
                  dataKey={k}
                  stroke={gaya.warna}
                  strokeDasharray={gaya.pola}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-xs text-stone-500 dark:text-stone-400">
        Skor model dari prakiraan cuaca. Indikatif, bukan kepastian.
      </figcaption>
      <table className="sr-only">
        <caption>Data tren skor risiko</caption>
        <thead>
          <tr>
            <th scope="col">Tanggal</th>
            {kode.map((k) => (
              <th scope="col" key={k}>
                {namaKode(k)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {titik.map((t) => (
            <tr key={t.tanggal}>
              <th scope="row">{t.tanggal}</th>
              {kode.map((k) => (
                <td key={k}>{t.skor[k] === undefined ? "-" : `${Math.round(t.skor[k] * 100)}%`}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
