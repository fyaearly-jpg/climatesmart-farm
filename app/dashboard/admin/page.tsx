"use client";

// app/dashboard/admin/page.tsx
// Kelola Akun (KONTRAK bagian 12): daftar akun dengan filter peran dan status, tambah, ubah,
// hapus, kunci akun, serta persetujuan penyuluh dengan lahan binaan (lahan_ids).
// Khusus peran admin (proxy.ts dan backend sama-sama menolak peran lain).

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useId, useState } from "react";
import { ErrorBanner, Skeleton } from "@/components/ui/AsyncUI";
import { RoleBadge, StatusAkunBadge } from "@/components/ui/Badge";
import { Field } from "@/components/ui/Field";
import { FilterChips } from "@/components/ui/FilterChips";
import {
  kelasGalatKotak,
  kelasInput,
  kelasJudulHalaman,
  kelasKartu,
  kelasLabel,
  kelasSuksesKotak,
  redup,
  tombolBahaya,
  tombolSekunder,
  tombolUtama,
} from "@/components/ui/styles";
import { api, getErrorMessage, queryKeys } from "@/lib/api";
import { type Role, RoleEnum, type StatusAkun, type User } from "@/lib/schemas";
import { AkunBaruInputSchema, AkunUbahInputSchema } from "@/lib/schemas.should";

type FilterRole = Role | "semua";
type FilterStatus = StatusAkun | "semua";

const OPSI_ROLE: { nilai: FilterRole; teks: string }[] = [
  { nilai: "semua", teks: "Semua peran" },
  { nilai: "petani", teks: "Petani" },
  { nilai: "penyuluh", teks: "Penyuluh" },
  { nilai: "admin", teks: "Admin" },
];
const OPSI_STATUS: { nilai: FilterStatus; teks: string }[] = [
  { nilai: "semua", teks: "Semua status" },
  { nilai: "pending", teks: "Menunggu" },
  { nilai: "aktif", teks: "Aktif" },
  { nilai: "ditolak", teks: "Ditolak" },
  { nilai: "nonaktif", teks: "Terkunci" },
];
const LABEL_ROLE: Record<Role, string> = { petani: "Petani", penyuluh: "Penyuluh", admin: "Admin" };

const bersihkanWa = (v: string) => v.replace(/[\s-]/g, "");

/* -------------------------------------------------------------------- */
/* Tambah akun                                                          */
/* -------------------------------------------------------------------- */

type GalatBaru = Partial<
  Record<"nama" | "username" | "email" | "password" | "no_whatsapp", string>
>;

function FormAkunBaru({
  onSelesai,
  onBatal,
}: {
  onSelesai: (nama: string) => void;
  onBatal: () => void;
}) {
  const uid = useId();
  const queryClient = useQueryClient();
  const [nilai, setNilai] = useState({
    nama: "",
    username: "",
    email: "",
    password: "",
    no_whatsapp: "",
  });
  const [role, setRole] = useState<Role>("penyuluh");
  const [galat, setGalat] = useState<GalatBaru>({});

  const buat = useMutation({
    mutationFn: api.users.create,
    onSuccess: (u) => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      onSelesai(u.nama);
    },
  });
  const ubah = (k: keyof typeof nilai) => (v: string) => setNilai((n) => ({ ...n, [k]: v }));

  function kirim(e: FormEvent) {
    e.preventDefault();
    const parsed = AkunBaruInputSchema.safeParse({
      ...nilai,
      nama: nilai.nama.trim(),
      username: nilai.username.trim(),
      no_whatsapp: bersihkanWa(nilai.no_whatsapp),
      role,
    });
    if (!parsed.success) {
      const baru: GalatBaru = {};
      for (const i of parsed.error.issues) {
        const k = i.path[0] as keyof GalatBaru;
        baru[k] ??= i.message;
      }
      setGalat(baru);
      return;
    }
    setGalat({});
    buat.mutate(parsed.data);
  }

  return (
    <form
      onSubmit={kirim}
      noValidate
      className={`${kelasKartu} flex flex-col gap-4`}
      aria-label="Tambah akun"
    >
      <h2 className="font-semibold text-stone-800 dark:text-white">Tambah akun</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={`${uid}-nama`}
          label="Nama lengkap"
          value={nilai.nama}
          onChange={ubah("nama")}
          galat={galat.nama}
        />
        <Field
          id={`${uid}-user`}
          label="Username"
          value={nilai.username}
          onChange={ubah("username")}
          galat={galat.username}
        />
        <Field
          id={`${uid}-email`}
          label="Email"
          type="email"
          inputMode="email"
          value={nilai.email}
          onChange={ubah("email")}
          galat={galat.email}
        />
        <Field
          id={`${uid}-wa`}
          label="Nomor WhatsApp"
          type="tel"
          inputMode="tel"
          value={nilai.no_whatsapp}
          onChange={ubah("no_whatsapp")}
          galat={galat.no_whatsapp}
          placeholder="081234567890"
        />
        <Field
          id={`${uid}-sandi`}
          label="Kata sandi awal"
          type="password"
          autoComplete="new-password"
          value={nilai.password}
          onChange={ubah("password")}
          galat={galat.password}
          hint="Minimal 8 karakter dan mengandung angka."
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-role`} className={kelasLabel}>
            Peran
          </label>
          <select
            id={`${uid}-role`}
            className={kelasInput}
            value={role}
            onChange={(e) => setRole(RoleEnum.parse(e.target.value))}
          >
            {RoleEnum.options.map((r) => (
              <option key={r} value={r}>
                {LABEL_ROLE[r]}
              </option>
            ))}
          </select>
          <p className={`text-xs ${redup}`}>Akun yang dibuat admin langsung berstatus aktif.</p>
        </div>
      </div>
      {buat.isError && (
        <p role="alert" className={kelasGalatKotak}>
          {getErrorMessage(buat.error)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={buat.isPending} className={tombolUtama}>
          {buat.isPending ? "Menyimpan..." : "Buat akun"}
        </button>
        <button type="button" onClick={onBatal} className={tombolSekunder}>
          Batal
        </button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------- */
/* Ubah akun                                                            */
/* -------------------------------------------------------------------- */

function FormAkunUbah({
  user,
  onSelesai,
  onBatal,
}: {
  user: User;
  onSelesai: () => void;
  onBatal: () => void;
}) {
  const uid = useId();
  const queryClient = useQueryClient();
  const [nama, setNama] = useState(user.nama);
  const [email, setEmail] = useState(user.email);
  const [wa, setWa] = useState(user.no_whatsapp ?? "");
  const [galat, setGalat] = useState<Partial<Record<"nama" | "email" | "no_whatsapp", string>>>({});

  const simpan = useMutation({
    mutationFn: (input: Parameters<typeof api.users.update>[1]) =>
      api.users.update(user.id_user, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      onSelesai();
    },
  });

  function kirim(e: FormEvent) {
    e.preventDefault();
    const parsed = AkunUbahInputSchema.safeParse({
      nama: nama.trim(),
      email: email.trim(),
      no_whatsapp: bersihkanWa(wa),
    });
    if (!parsed.success) {
      const baru: typeof galat = {};
      for (const i of parsed.error.issues) {
        const k = i.path[0] as keyof typeof galat;
        baru[k] ??= i.message;
      }
      setGalat(baru);
      return;
    }
    setGalat({});
    simpan.mutate(parsed.data);
  }

  return (
    <form
      onSubmit={kirim}
      noValidate
      className={`${kelasKartu} flex flex-col gap-4`}
      aria-label={`Ubah akun ${user.nama}`}
    >
      <h2 className="font-semibold text-stone-800 dark:text-white">Ubah akun {user.username}</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          id={`${uid}-nama`}
          label="Nama lengkap"
          value={nama}
          onChange={setNama}
          galat={galat.nama}
        />
        <Field
          id={`${uid}-email`}
          label="Email"
          type="email"
          inputMode="email"
          value={email}
          onChange={setEmail}
          galat={galat.email}
        />
        <Field
          id={`${uid}-wa`}
          label="Nomor WhatsApp"
          type="tel"
          inputMode="tel"
          value={wa}
          onChange={setWa}
          galat={galat.no_whatsapp}
        />
      </div>
      {simpan.isError && (
        <p role="alert" className={kelasGalatKotak}>
          {getErrorMessage(simpan.error)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={simpan.isPending} className={tombolUtama}>
          {simpan.isPending ? "Menyimpan..." : "Simpan perubahan"}
        </button>
        <button type="button" onClick={onBatal} className={tombolSekunder}>
          Batal
        </button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------- */
/* Persetujuan penyuluh                                                 */
/* -------------------------------------------------------------------- */

function PanelSetujui({
  user,
  onSelesai,
  onBatal,
}: {
  user: User;
  onSelesai: (pesan: string) => void;
  onBatal: () => void;
}) {
  const queryClient = useQueryClient();
  const lahan = useQuery({ queryKey: queryKeys.lahan, queryFn: api.lahan.list });
  const [dipilih, setDipilih] = useState<number[]>([]);
  const [manual, setManual] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  const putuskan = useMutation({
    mutationFn: (v: { keputusan: "setujui" | "tolak"; lahan_ids: number[] }) =>
      api.users.approve(user.id_user, v),
    onSuccess: (hasil) => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      onSelesai(
        hasil.status_akun === "aktif"
          ? `Akun ${user.nama} disetujui dan bisa masuk.`
          : `Akun ${user.nama} ditolak.`,
      );
    },
  });

  const punyaDaftar = (lahan.data?.length ?? 0) > 0;

  function setujui() {
    let ids = dipilih;
    if (!punyaDaftar) {
      const bagian = manual.split(/[,\s]+/).filter(Boolean);
      ids = bagian.map(Number);
      if (ids.some((n) => !Number.isInteger(n) || n <= 0)) {
        setGalat("ID lahan harus berupa angka bulat positif, dipisah koma. Contoh: 3, 7");
        return;
      }
    }
    setGalat(null);
    putuskan.mutate({ keputusan: "setujui", lahan_ids: ids });
  }

  return (
    <section
      className={`${kelasKartu} flex flex-col gap-4`}
      aria-label={`Persetujuan ${user.nama}`}
    >
      <h2 className="font-semibold text-stone-800 dark:text-white">Setujui penyuluh {user.nama}</h2>
      <p className={`text-sm ${redup}`}>
        Pilih lahan yang akan menjadi binaan penyuluh ini. Penyuluh hanya melihat dan memvalidasi
        rekomendasi di lahan binaannya.
      </p>

      {lahan.isPending && (
        <p role="status" className={`text-sm ${redup}`}>
          Memuat daftar lahan...
        </p>
      )}
      {lahan.isError && (
        <p role="alert" className={kelasGalatKotak}>
          {getErrorMessage(lahan.error)}
        </p>
      )}
      {lahan.isSuccess && punyaDaftar && (
        <fieldset className="grid gap-2 border-0 p-0 sm:grid-cols-2">
          <legend className="sr-only">Lahan binaan</legend>
          {lahan.data.map((l) => (
            <label key={l.id_lahan} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={dipilih.includes(l.id_lahan)}
                onChange={() =>
                  setDipilih((d) =>
                    d.includes(l.id_lahan) ? d.filter((x) => x !== l.id_lahan) : [...d, l.id_lahan],
                  )
                }
              />
              <span className="text-stone-800 dark:text-stone-100">
                {l.nama_lahan} <span className={redup}>(#{l.id_lahan})</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {lahan.isSuccess && !punyaDaftar && (
        <Field
          id={`manual-${user.id_user}`}
          label="ID lahan binaan"
          value={manual}
          onChange={setManual}
          placeholder="3, 7"
          hint="Daftar lahan tidak tersedia untuk admin, isi ID lahan dipisah koma. Boleh kosong."
        />
      )}
      {galat && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {galat}
        </p>
      )}
      {putuskan.isError && (
        <p role="alert" className={kelasGalatKotak}>
          {getErrorMessage(putuskan.error)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={putuskan.isPending || lahan.isPending}
          onClick={setujui}
          className={tombolUtama}
        >
          {putuskan.isPending ? "Menyimpan..." : "Setujui akun"}
        </button>
        <button type="button" onClick={onBatal} className={tombolSekunder}>
          Batal
        </button>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------- */
/* Halaman                                                              */
/* -------------------------------------------------------------------- */

type Panel =
  | { jenis: "tambah" }
  | { jenis: "ubah"; user: User }
  | { jenis: "setujui"; user: User }
  | { jenis: "hapus"; user: User }
  | null;

export default function KelolaAkunPage() {
  const queryClient = useQueryClient();
  const [role, setRole] = useState<FilterRole>("semua");
  const [status, setStatus] = useState<FilterStatus>("semua");
  const [page, setPage] = useState(1);
  const [panel, setPanel] = useState<Panel>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  const roleParam = role === "semua" ? undefined : role;
  const statusParam = status === "semua" ? undefined : status;
  const daftar = useQuery({
    queryKey: queryKeys.users(roleParam, statusParam, page),
    queryFn: () =>
      api.users.list({
        ...(roleParam ? { role: roleParam } : {}),
        ...(statusParam ? { status_akun: statusParam } : {}),
        page,
      }),
    placeholderData: keepPreviousData,
  });
  const saya = useQuery({ queryKey: queryKeys.profil, queryFn: api.auth.me });

  const muatUlang = () => queryClient.invalidateQueries({ queryKey: ["users"] });
  const ubahStatus = useMutation({
    mutationFn: (v: { user: User; status_akun: StatusAkun }) =>
      api.users.update(v.user.id_user, { status_akun: v.status_akun }),
    onSuccess: (u) => {
      setPesan(
        u.status_akun === "nonaktif" ? `Akun ${u.nama} dikunci.` : `Kunci akun ${u.nama} dibuka.`,
      );
      void muatUlang();
    },
  });
  const hapus = useMutation({
    mutationFn: (u: User) => api.users.remove(u.id_user),
    onSuccess: (_d, u) => {
      setPesan(`Akun ${u.nama} dihapus.`);
      setPanel(null);
      void muatUlang();
    },
  });
  const tolak = useMutation({
    mutationFn: (u: User) => api.users.approve(u.id_user, { keputusan: "tolak", lahan_ids: [] }),
    onSuccess: (_d, u) => {
      setPesan(`Akun ${u.nama} ditolak.`);
      void muatUlang();
    },
  });

  function bukaPanel(p: Panel) {
    setPesan(null);
    hapus.reset();
    setPanel(p);
  }
  function ubahFilter<T>(set: (v: T) => void) {
    return (v: T) => {
      set(v);
      setPage(1);
    };
  }

  const total = daftar.data?.meta.total ?? 0;
  const totalHalaman = Math.max(1, Math.ceil(total / (daftar.data?.meta.per_page ?? 20)));
  const galatAksi = ubahStatus.error ?? tolak.error;

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className={kelasJudulHalaman}>Kelola akun</h1>
          <p className={`mt-1 text-sm ${redup}`}>
            Setujui pendaftaran penyuluh, kunci akun, dan atur data pengguna.
          </p>
        </div>
        <button
          type="button"
          onClick={() => bukaPanel({ jenis: "tambah" })}
          className={tombolUtama}
        >
          Tambah akun
        </button>
      </header>

      <div className="flex flex-col gap-2">
        <FilterChips
          label="Filter peran"
          options={OPSI_ROLE}
          value={role}
          onChange={ubahFilter(setRole)}
        />
        <FilterChips
          label="Filter status"
          options={OPSI_STATUS}
          value={status}
          onChange={ubahFilter(setStatus)}
        />
      </div>

      <div aria-live="polite" className="flex flex-col gap-2">
        {pesan && (
          <p role="status" className={kelasSuksesKotak}>
            {pesan}
          </p>
        )}
        {galatAksi && (
          <p role="alert" className={kelasGalatKotak}>
            {getErrorMessage(galatAksi)}
          </p>
        )}
      </div>

      {panel?.jenis === "tambah" && (
        <FormAkunBaru
          onSelesai={(nama) => {
            setPanel(null);
            setPesan(`Akun ${nama} dibuat.`);
          }}
          onBatal={() => setPanel(null)}
        />
      )}
      {panel?.jenis === "ubah" && (
        <FormAkunUbah
          key={panel.user.id_user}
          user={panel.user}
          onSelesai={() => {
            setPesan(`Akun ${panel.user.nama} diperbarui.`);
            setPanel(null);
          }}
          onBatal={() => setPanel(null)}
        />
      )}
      {panel?.jenis === "setujui" && (
        <PanelSetujui
          key={panel.user.id_user}
          user={panel.user}
          onSelesai={(p) => {
            setPesan(p);
            setPanel(null);
          }}
          onBatal={() => setPanel(null)}
        />
      )}
      {panel?.jenis === "hapus" && (
        <section
          className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
          aria-label="Konfirmasi hapus"
        >
          <p>
            Hapus akun {panel.user.nama} ({panel.user.username})? Tindakan ini tidak dapat
            dibatalkan.
          </p>
          {hapus.isError && (
            <p role="alert" className="mt-1 font-medium">
              {getErrorMessage(hapus.error)}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={hapus.isPending}
              onClick={() => hapus.mutate(panel.user)}
              className={tombolBahaya}
            >
              {hapus.isPending ? "Menghapus..." : "Ya, hapus"}
            </button>
            <button type="button" onClick={() => setPanel(null)} className={tombolSekunder}>
              Batal
            </button>
          </div>
        </section>
      )}

      {daftar.isPending && <Skeleton lines={5} />}
      {daftar.isError && (
        <ErrorBanner
          message={getErrorMessage(daftar.error)}
          onRetry={() => void daftar.refetch()}
        />
      )}
      {daftar.isSuccess && daftar.data.data.length === 0 && (
        <p
          role="status"
          className={`${kelasKartu} text-center text-sm text-stone-700 dark:text-stone-300`}
        >
          Tidak ada akun yang cocok dengan filter.
        </p>
      )}

      {daftar.isSuccess && daftar.data.data.length > 0 && (
        <div className={`${kelasKartu} overflow-x-auto p-0`}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Daftar akun, {total} akun</caption>
            <thead>
              <tr className="border-b border-stone-200 text-xs text-stone-500 dark:border-white/10 dark:text-stone-400">
                <th scope="col" className="px-4 py-3">
                  Akun
                </th>
                <th scope="col" className="px-4 py-3">
                  Peran
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {daftar.data.data.map((u) => {
                const dirisendiri = saya.data?.id_user === u.id_user;
                const menungguPenyuluh = u.role === "penyuluh" && u.status_akun === "pending";
                return (
                  <tr
                    key={u.id_user}
                    className="border-b border-stone-100 align-top dark:border-white/5"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-800 dark:text-white">{u.nama}</p>
                      <p className="text-stone-500 dark:text-stone-400">
                        {u.username} · {u.email}
                      </p>
                      {u.no_whatsapp && (
                        <p className="text-stone-500 dark:text-stone-400">{u.no_whatsapp}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusAkunBadge status={u.status_akun} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {menungguPenyuluh && (
                          <>
                            <button
                              type="button"
                              aria-label={`Setujui ${u.nama}`}
                              onClick={() => bukaPanel({ jenis: "setujui", user: u })}
                              className={tombolUtama}
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              aria-label={`Tolak ${u.nama}`}
                              disabled={tolak.isPending}
                              onClick={() => {
                                setPesan(null);
                                tolak.mutate(u);
                              }}
                              className={tombolSekunder}
                            >
                              Tolak
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          aria-label={`Ubah ${u.nama}`}
                          onClick={() => bukaPanel({ jenis: "ubah", user: u })}
                          className={tombolSekunder}
                        >
                          Ubah
                        </button>
                        {u.status_akun === "aktif" && !dirisendiri && (
                          <button
                            type="button"
                            aria-label={`Kunci akun ${u.nama}`}
                            disabled={ubahStatus.isPending}
                            onClick={() => {
                              setPesan(null);
                              ubahStatus.mutate({ user: u, status_akun: "nonaktif" });
                            }}
                            className={tombolSekunder}
                          >
                            Kunci akun
                          </button>
                        )}
                        {u.status_akun === "nonaktif" && (
                          <button
                            type="button"
                            aria-label={`Buka kunci ${u.nama}`}
                            disabled={ubahStatus.isPending}
                            onClick={() => {
                              setPesan(null);
                              ubahStatus.mutate({ user: u, status_akun: "aktif" });
                            }}
                            className={tombolSekunder}
                          >
                            Buka kunci
                          </button>
                        )}
                        {!dirisendiri && (
                          <button
                            type="button"
                            aria-label={`Hapus ${u.nama}`}
                            onClick={() => bukaPanel({ jenis: "hapus", user: u })}
                            className={tombolSekunder}
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {daftar.isSuccess && totalHalaman > 1 && (
        <nav aria-label="Halaman akun" className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className={tombolSekunder}
          >
            Sebelumnya
          </button>
          <span className={`text-sm ${redup}`}>
            Halaman {page} dari {totalHalaman}
          </span>
          <button
            type="button"
            disabled={page >= totalHalaman}
            onClick={() => setPage((p) => p + 1)}
            className={tombolSekunder}
          >
            Berikutnya
          </button>
        </nav>
      )}
    </div>
  );
}
