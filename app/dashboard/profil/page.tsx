"use client";

// app/dashboard/profil/page.tsx
// Profil: ubah nama dan nomor WhatsApp (tujuan peringatan hama dan penyakit), dan ganti kata
// sandi. Terbuka untuk semua peran. PATCH /auth/me (KONTRAK bagian 3).

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { ErrorBanner, Skeleton } from "@/components/ui/AsyncUI";
import { RoleBadge } from "@/components/ui/Badge";
import { Field } from "@/components/ui/Field";
import {
  kelasGalatKotak,
  kelasJudulHalaman,
  kelasKartu,
  kelasSuksesKotak,
  redup,
  tombolUtama,
} from "@/components/ui/styles";
import { api, getErrorMessage, queryKeys } from "@/lib/api";
import type { User } from "@/lib/schemas";
import { ProfilInputSchema } from "@/lib/schemas.should";

type Galat = Partial<Record<"nama" | "no_whatsapp" | "password_lama" | "password_baru", string>>;

function galatDariIssue(issues: { path: PropertyKey[]; message: string }[]): Galat {
  const hasil: Galat = {};
  for (const i of issues) {
    const k = i.path[0];
    if (k === "nama" || k === "no_whatsapp" || k === "password_lama" || k === "password_baru") {
      hasil[k] ??= i.message;
    }
  }
  return hasil;
}

function FormDataDiri({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const [nama, setNama] = useState(user.nama);
  const [wa, setWa] = useState(user.no_whatsapp ?? "");
  const [galat, setGalat] = useState<Galat>({});

  const simpan = useMutation({
    mutationFn: api.auth.ubahProfil,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.profil }),
  });

  function kirim(e: FormEvent) {
    e.preventDefault();
    simpan.reset();
    const parsed = ProfilInputSchema.safeParse({
      nama: nama.trim(),
      no_whatsapp: wa.replace(/[\s-]/g, ""),
    });
    if (!parsed.success) {
      setGalat(galatDariIssue(parsed.error.issues));
      return;
    }
    setGalat({});
    simpan.mutate(parsed.data);
  }

  return (
    <form onSubmit={kirim} noValidate className="flex flex-col gap-4">
      <Field
        id="profil-nama"
        label="Nama lengkap"
        value={nama}
        onChange={setNama}
        galat={galat.nama}
        autoComplete="name"
      />
      <Field
        id="profil-wa"
        label="Nomor WhatsApp"
        value={wa}
        onChange={setWa}
        galat={galat.no_whatsapp}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="081234567890"
        hint="Peringatan hama dan penyakit dikirim ke nomor ini. Pesan tetap tersimpan di Kotak Masuk."
      />
      {simpan.isError && (
        <p role="alert" className={kelasGalatKotak}>
          {getErrorMessage(simpan.error)}
        </p>
      )}
      {simpan.isSuccess && (
        <p role="status" className={kelasSuksesKotak}>
          Profil tersimpan. Nama di bilah atas ikut berubah setelah Anda masuk kembali.
        </p>
      )}
      <div>
        <button type="submit" disabled={simpan.isPending} className={tombolUtama}>
          {simpan.isPending ? "Menyimpan..." : "Simpan profil"}
        </button>
      </div>
    </form>
  );
}

function FormSandi() {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [galat, setGalat] = useState<Galat>({});

  const ganti = useMutation({
    mutationFn: api.auth.ubahProfil,
    onSuccess: () => {
      setLama("");
      setBaru("");
    },
  });

  function kirim(e: FormEvent) {
    e.preventDefault();
    ganti.reset();
    const parsed = ProfilInputSchema.safeParse({ password_lama: lama, password_baru: baru });
    if (!parsed.success) {
      setGalat(galatDariIssue(parsed.error.issues));
      return;
    }
    if (!baru) {
      setGalat({ password_baru: "Kata sandi baru wajib diisi." });
      return;
    }
    setGalat({});
    ganti.mutate(parsed.data);
  }

  return (
    <form onSubmit={kirim} noValidate className="flex flex-col gap-4">
      <Field
        id="sandi-lama"
        label="Kata sandi lama"
        type="password"
        value={lama}
        onChange={setLama}
        galat={galat.password_lama}
        autoComplete="current-password"
      />
      <Field
        id="sandi-baru"
        label="Kata sandi baru"
        type="password"
        value={baru}
        onChange={setBaru}
        galat={galat.password_baru}
        autoComplete="new-password"
        hint="Minimal 8 karakter dan mengandung angka."
      />
      {ganti.isError && (
        <p role="alert" className={kelasGalatKotak}>
          {getErrorMessage(ganti.error)}
        </p>
      )}
      {ganti.isSuccess && (
        <p role="status" className={kelasSuksesKotak}>
          Kata sandi diganti.
        </p>
      )}
      <div>
        <button type="submit" disabled={ganti.isPending} className={tombolUtama}>
          {ganti.isPending ? "Menyimpan..." : "Ganti kata sandi"}
        </button>
      </div>
    </form>
  );
}

export default function ProfilPage() {
  const profil = useQuery({ queryKey: queryKeys.profil, queryFn: api.auth.me });

  return (
    <div className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-6">
      <header>
        <h1 className={kelasJudulHalaman}>Profil</h1>
        <p className={`mt-1 text-sm ${redup}`}>
          Data akun Anda dan nomor tujuan peringatan WhatsApp.
        </p>
      </header>

      {profil.isPending && <Skeleton lines={4} />}
      {profil.isError && (
        <ErrorBanner
          message={getErrorMessage(profil.error)}
          onRetry={() => void profil.refetch()}
        />
      )}

      {profil.isSuccess && (
        <>
          <section className={kelasKartu} aria-labelledby="judul-akun">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="judul-akun" className="font-semibold text-stone-800 dark:text-white">
                {profil.data.username}
              </h2>
              <RoleBadge role={profil.data.role} />
            </div>
            <p className={`mt-1 text-sm ${redup}`}>{profil.data.email}</p>
          </section>

          <section className={kelasKartu} aria-labelledby="judul-data">
            <h2 id="judul-data" className="mb-4 font-semibold text-stone-800 dark:text-white">
              Ubah data diri
            </h2>
            <FormDataDiri key={profil.data.id_user} user={profil.data} />
          </section>

          <section className={kelasKartu} aria-labelledby="judul-sandi">
            <h2 id="judul-sandi" className="mb-4 font-semibold text-stone-800 dark:text-white">
              Ganti kata sandi
            </h2>
            <FormSandi />
          </section>
        </>
      )}
    </div>
  );
}
