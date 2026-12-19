// lib/schemas.should.ts
//
// Skema untuk: (1) profil dan administrasi akun (KONTRAK bagian 3 dan 12, dipakai uji kontrak),
// dan (2) endpoint [Should] pada KONTRAK bagian 10 dan 11.
//
// PERHATIAN: bagian (2) DISUSUN BERDASARKAN DESKRIPSI FITUR, bukan salinan dari teks KONTRAK,
// karena berkas KONTRAK tidak ada di repositori ini (uji kontrak juga belum memeriksa bagian
// 10 dan 11). Path dan bentuk data ada di lib/api.ts, bagian "[Should]". Cocokkan dengan
// KONTRAK sebelum dipakai ke backend asli; cukup ubah skema ini dan lib/api.ts.

import { z } from "zod";
import {
  FaseEnum,
  KodeHamaEnum,
  KodeMusimanEnum,
  KodePenyakitEnum,
  LahanIdSchema,
  noWhatsappSchema,
  passwordSchema,
  RekomendasiIdSchema,
  RoleEnum,
  StatusAkunEnum,
  TanggalSchema,
  TingkatEnum,
  WaktuSchema,
} from "./schemas";

/* -------------------------------------------------------------------- */
/* Profil (PATCH /auth/me)                                              */
/* -------------------------------------------------------------------- */

export const ProfilInputSchema = z
  .object({
    nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(60, "Nama maksimal 60 karakter"),
    no_whatsapp: noWhatsappSchema,
    password_lama: z.string().optional(),
    password_baru: passwordSchema.optional(),
  })
  .partial()
  .refine((v) => !v.password_baru || !!v.password_lama, {
    path: ["password_lama"],
    message: "Kata sandi lama wajib diisi untuk mengganti kata sandi",
  });
export type ProfilInput = z.infer<typeof ProfilInputSchema>;

/* -------------------------------------------------------------------- */
/* Admin (KONTRAK bagian 12): /users                                    */
/* -------------------------------------------------------------------- */

export const AkunBaruInputSchema = z.object({
  nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(60, "Nama maksimal 60 karakter"),
  username: z.string().trim().min(3, "Username minimal 3 karakter"),
  email: z.email("Format email tidak valid"),
  password: passwordSchema,
  role: RoleEnum,
  no_whatsapp: noWhatsappSchema,
});
export type AkunBaruInput = z.infer<typeof AkunBaruInputSchema>;

export const AkunUbahInputSchema = z
  .object({
    nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(60, "Nama maksimal 60 karakter"),
    email: z.email("Format email tidak valid"),
    no_whatsapp: noWhatsappSchema,
    status_akun: StatusAkunEnum,
  })
  .partial();
export type AkunUbahInput = z.infer<typeof AkunUbahInputSchema>;

export const PersetujuanInputSchema = z.object({
  keputusan: z.enum(["setujui", "tolak"]),
  lahan_ids: z.array(z.number().int().positive()).default([]),
});
export type PersetujuanInput = z.input<typeof PersetujuanInputSchema>;

export const PersetujuanHasilSchema = z.object({
  id_user: z.number().int(),
  status_akun: StatusAkunEnum,
});

export const RegisterPenyuluhHasilSchema = z.object({
  id_user: z.number().int(),
  role: z.literal("penyuluh"),
  status_akun: z.literal("pending"),
});

/* -------------------------------------------------------------------- */
/* [Should] Tindak lanjut dan laporan serangan                          */
/* -------------------------------------------------------------------- */

export const TindakanEnum = z.enum(["sudah_dilakukan", "ditunda", "tidak_dilakukan"]);
export type Tindakan = z.infer<typeof TindakanEnum>;

export const TindakLanjutInputSchema = z.object({
  tindakan: TindakanEnum,
  catatan: z.string().trim().max(120, "Catatan maksimal 120 karakter").optional(),
});
export type TindakLanjutInput = z.infer<typeof TindakLanjutInputSchema>;

export const TindakLanjutHasilSchema = z.object({
  id_rekomendasi: RekomendasiIdSchema,
  tindakan: TindakanEnum,
});

export const KodeSeranganEnum = z.union([KodePenyakitEnum, KodeHamaEnum, KodeMusimanEnum]);
export const KeparahanEnum = z.enum(["ringan", "sedang", "berat"]);
export type Keparahan = z.infer<typeof KeparahanEnum>;

export const LaporSeranganInputSchema = z.object({
  kode: KodeSeranganEnum,
  tanggal_ditemukan: TanggalSchema,
  keparahan: KeparahanEnum,
  luas_terdampak_persen: z
    .number({ error: "Luas terdampak wajib berupa angka" })
    .min(0, "Luas terdampak minimal 0")
    .max(100, "Luas terdampak maksimal 100")
    .optional(),
  catatan: z.string().trim().max(120, "Catatan maksimal 120 karakter").optional(),
});
export type LaporSeranganInput = z.infer<typeof LaporSeranganInputSchema>;

export const LaporSeranganHasilSchema = z.object({
  id_laporan: z.number().int(),
  id_lahan: LahanIdSchema,
});

/* -------------------------------------------------------------------- */
/* [Should] Riwayat dan tren                                            */
/* -------------------------------------------------------------------- */

export const TitikRiwayatSchema = z.object({
  tanggal: TanggalSchema,
  /** Skor 0 sampai 1 per kode penyakit atau hama (contoh `blas`, `wereng_coklat`). */
  skor: z.record(z.string(), z.number().min(0).max(1)),
  tingkat_tertinggi: TingkatEnum,
});
export type TitikRiwayat = z.infer<typeof TitikRiwayatSchema>;

export const RiwayatSchema = z.object({
  id_lahan: LahanIdSchema,
  titik: z.array(TitikRiwayatSchema),
  laporan: z
    .array(
      z.object({
        tanggal: TanggalSchema,
        nama: z.string(),
        keparahan: KeparahanEnum,
      }),
    )
    .default([]),
  koreksi: z
    .array(
      z.object({
        tanggal: TanggalSchema,
        nama: z.string(),
        status_validasi: z.enum(["disetujui", "diubah", "ditolak"]),
        catatan: z.string().nullable().optional(),
      }),
    )
    .default([]),
});
export type Riwayat = z.infer<typeof RiwayatSchema>;

/* -------------------------------------------------------------------- */
/* [Should] Katalog hama dan penyakit                                   */
/* -------------------------------------------------------------------- */

export const KatalogItemSchema = z.object({
  kode: z.string(),
  nama: z.string(),
  jenis: z.enum(["penyakit", "hama", "musiman"]),
  ringkasan: z.string(),
  gejala: z.array(z.string()),
  pemicu: z.array(z.string()).default([]),
  pengendalian: z.array(z.string()).default([]),
});
export type KatalogItem = z.infer<typeof KatalogItemSchema>;

/* -------------------------------------------------------------------- */
/* [Should] Monitoring lahan binaan (penyuluh)                          */
/* -------------------------------------------------------------------- */

export const LahanBinaanSchema = z.object({
  id_lahan: LahanIdSchema,
  nama_lahan: z.string(),
  pemilik: z.string(),
  hst: z.number().int().min(0).nullable(),
  fase: FaseEnum.nullable(),
  tingkat_tertinggi: TingkatEnum.nullable(),
  menunggu_validasi: z.number().int().min(0),
  diperbarui: WaktuSchema.nullable(),
});
export type LahanBinaan = z.infer<typeof LahanBinaanSchema>;
