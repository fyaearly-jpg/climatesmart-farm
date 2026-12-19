"use client";

// components/CoordinatePicker.tsx
// Pemilih koordinat lahan. Tiga cara mengisi: ketik manual, tempel hasil salin dari Google Maps,
// atau pakai lokasi perangkat. Peta tertanam belum dipakai karena CSP (next.config.ts) belum
// mengizinkan gambar ubin peta; sebagai gantinya ada tautan "Cek di peta" yang membuka tab baru.

import { useEffect, useState } from "react";
import { Field } from "@/components/ui/Field";
import { kelasInput, kelasLabel, redup, tombolSekunder } from "@/components/ui/styles";
import { formatKoordinat, parseAngka, parseKoordinatTempel } from "@/lib/form";

const PESAN_LOKASI: Record<number, string> = {
  1: "Izin lokasi ditolak. Isi koordinat secara manual, atau izinkan lokasi di pengaturan browser.",
  2: "Lokasi perangkat tidak tersedia. Isi koordinat secara manual.",
  3: "Mencari lokasi terlalu lama. Coba lagi atau isi koordinat secara manual.",
};

export interface NilaiKoordinat {
  lat: string;
  lon: string;
}

export interface CoordinatePickerProps {
  idPrefix: string;
  nilai: NilaiKoordinat;
  onChange: (baru: NilaiKoordinat) => void;
  galatLat?: string | undefined;
  galatLon?: string | undefined;
}

export function CoordinatePicker({
  idPrefix,
  nilai,
  onChange,
  galatLat,
  galatLon,
}: CoordinatePickerProps) {
  const [bisaLokasi, setBisaLokasi] = useState(false);
  const [lokasi, setLokasi] = useState<{ memuat: boolean; pesan: string | null }>({
    memuat: false,
    pesan: null,
  });
  const [tempel, setTempel] = useState("");
  const [galatTempel, setGalatTempel] = useState<string | null>(null);

  // Diperiksa setelah mount agar HTML server dan klien sama (tidak ada navigator di server).
  useEffect(() => {
    setBisaLokasi("geolocation" in navigator);
  }, []);

  function pakaiLokasi() {
    setLokasi({ memuat: true, pesan: null });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ lat: pos.coords.latitude.toFixed(6), lon: pos.coords.longitude.toFixed(6) });
        setLokasi({
          memuat: false,
          pesan: "Koordinat terisi dari lokasi perangkat. Periksa lagi sebelum menyimpan.",
        });
      },
      (err) =>
        setLokasi({
          memuat: false,
          pesan: PESAN_LOKASI[err.code] ?? "Lokasi tidak dapat diambil.",
        }),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  function terapkanTempel(teks: string) {
    setTempel(teks);
    if (teks.trim() === "") {
      setGalatTempel(null);
      return;
    }
    const hasil = parseKoordinatTempel(teks);
    if (!hasil) {
      setGalatTempel('Format tidak dikenali. Contoh yang benar: "-7.6298, 111.5239".');
      return;
    }
    setGalatTempel(null);
    onChange({ lat: String(hasil.lat), lon: String(hasil.lon) });
  }

  const lat = parseAngka(nilai.lat);
  const lon = parseAngka(nilai.lon);
  const bisaCekPeta = Number.isFinite(lat) && Number.isFinite(lon);

  return (
    <div className="flex flex-col gap-4">
      {bisaLokasi && (
        <div>
          <button
            type="button"
            onClick={pakaiLokasi}
            disabled={lokasi.memuat}
            className={tombolSekunder}
          >
            {lokasi.memuat ? "Mencari lokasi..." : "Pakai lokasi saya"}
          </button>
          {lokasi.pesan && (
            <p role="status" className={`mt-2 text-xs ${redup}`}>
              {lokasi.pesan}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-tempel`} className={kelasLabel}>
          Tempel koordinat dari Google Maps (opsional)
        </label>
        <input
          id={`${idPrefix}-tempel`}
          autoComplete="off"
          className={kelasInput}
          value={tempel}
          placeholder="-7.6298, 111.5239"
          aria-invalid={Boolean(galatTempel)}
          aria-describedby={galatTempel ? `${idPrefix}-tempel-galat` : undefined}
          onChange={(e) => terapkanTempel(e.target.value)}
        />
        {galatTempel && (
          <p
            id={`${idPrefix}-tempel-galat`}
            role="alert"
            className="text-xs text-red-600 dark:text-red-400"
          >
            {galatTempel}
          </p>
        )}
      </div>

      <Field
        id={`${idPrefix}-lat`}
        label="Latitude"
        value={nilai.lat}
        onChange={(v) => onChange({ ...nilai, lat: v })}
        galat={galatLat}
        placeholder="-7.6298"
        inputMode="decimal"
        hint="Di Google Maps: klik kanan pada lokasi lahan, lalu salin angka pertama."
      />
      <Field
        id={`${idPrefix}-lon`}
        label="Longitude"
        value={nilai.lon}
        onChange={(v) => onChange({ ...nilai, lon: v })}
        galat={galatLon}
        placeholder="111.5239"
        inputMode="decimal"
        hint="Angka kedua dari koordinat yang sama."
      />

      {bisaCekPeta && (
        <a
          href={`https://www.google.com/maps?q=${lat},${lon}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-brand-700 underline dark:text-brand-300"
        >
          Cek {formatKoordinat(lat, lon)} di peta<span className="sr-only"> (tab baru)</span>
        </a>
      )}
    </div>
  );
}
