// @vitest-environment jsdom
//
// tests/halaman-baru.test.tsx
// Halaman petani (jadwal, hama-penyakit, tindak-lanjut, riwayat, kenali), profil, monitoring
// penyuluh, dan Kelola Akun admin. Semua Client Component, fetch dimock mengikuti KONTRAK.

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useParams: () => ({ idLahan: "1" }),
  usePathname: () => "/dashboard",
}));

import KelolaAkunPage from "@/app/dashboard/admin/page";
import HamaPenyakitPage from "@/app/dashboard/hama-penyakit/page";
import JadwalPage from "@/app/dashboard/jadwal/page";
import KenaliPage from "@/app/dashboard/kenali/page";
import RiwayatBinaanPage from "@/app/dashboard/monitoring/[idLahan]/page";
import MonitoringPage from "@/app/dashboard/monitoring/page";
import ProfilPage from "@/app/dashboard/profil/page";
import RiwayatPage from "@/app/dashboard/riwayat/page";
import TindakLanjutPage from "@/app/dashboard/tindak-lanjut/page";

/* ---------------------------- data contoh ---------------------------- */

const LAHAN = [
  { id_lahan: 1, nama_lahan: "Sawah Utara", lokasi: { lat: -7.6, lon: 111.5 }, komoditas: "padi" },
];
const opt = (kode: string, id: number, nama: string, tingkat: string, skor: number) => ({
  kode,
  id_rekomendasi: id,
  nama,
  tingkat,
  skor,
  alasan: [`Alasan ${nama}`],
  pesan_waspada: `Waspada ${nama}`,
  saran: ["Kurangi pupuk nitrogen"],
  saran_tersedia: true,
  saran_label: "tervalidasi",
  status_validasi: "disetujui",
  catatan_penyuluh: null,
  indikatif: true,
});
const PREDIKSI = {
  id_lahan: 1,
  diperbarui: "2026-10-09T06:00:00+07:00",
  fase: { tanggal_tanam: "2026-09-01", varietas: "Inpari 32", hst: 38, fase: "vegetatif" },
  risiko_cuaca: {
    tingkat: "sedang",
    probabilitas: { rendah: 0.2, sedang: 0.5, tinggi: 0.3 },
    alasan: ["Hujan 3 hari berturut-turut"],
  },
  jadwal: [],
  penyakit: [opt("blas", 310, "Blas", "tinggi", 0.82)],
  hama: [opt("wereng_coklat", 311, "Wereng coklat", "rendah", 0.2)],
  musiman: [{ kode: "tikus", nama: "Tikus", pesan: "Waspada tikus di fase generatif" }],
};
const JADWAL = [
  {
    id_rekomendasi: 202,
    aktivitas: "penyemprotan",
    status: "siaga",
    tanggal: "2026-10-16",
    alasan: ["Risiko blas tinggi"],
    status_validasi: "menunggu",
  },
  {
    id_rekomendasi: 201,
    aktivitas: "pemupukan",
    status: "ditunda",
    tanggal: "2026-10-12",
    alasan: ["Hujan lebat diperkirakan"],
    status_validasi: "disetujui",
  },
];
const KATALOG = [
  {
    kode: "blas",
    nama: "Blas",
    jenis: "penyakit",
    ringkasan: "Jamur Pyricularia.",
    gejala: ["Bercak belah ketupat", "Leher malai patah"],
    pemicu: ["Kelembapan tinggi"],
    pengendalian: ["Varietas tahan"],
  },
  {
    kode: "tikus",
    nama: "Tikus sawah",
    jenis: "musiman",
    ringkasan: "Hama mamalia.",
    gejala: ["Batang terpotong miring"],
    pemicu: [],
    pengendalian: ["Gropyokan"],
  },
];
const RIWAYAT = {
  id_lahan: 1,
  titik: [
    { tanggal: "2026-10-01", skor: { blas: 0.3 }, tingkat_tertinggi: "sedang" },
    { tanggal: "2026-10-02", skor: { blas: 0.6 }, tingkat_tertinggi: "sedang" },
  ],
  laporan: [{ tanggal: "2026-10-02", nama: "Blas", keparahan: "ringan" }],
  koreksi: [
    { tanggal: "2026-10-03", nama: "Blas", status_validasi: "diubah", catatan: "Sesuaikan dosis" },
  ],
};
const ME = {
  id_user: 5,
  nama: "Pak Subur",
  role: "petani",
  status_akun: "aktif",
  username: "pak_subur",
  email: "subur@mail.com",
  no_whatsapp: "081234567890",
};
const BINAAN = [
  {
    id_lahan: 2,
    nama_lahan: "Sawah Selatan",
    pemilik: "Bu Sari",
    hst: 10,
    fase: "awal",
    tingkat_tertinggi: "rendah",
    menunggu_validasi: 0,
    diperbarui: "2026-10-09T06:00:00+07:00",
  },
  {
    id_lahan: 1,
    nama_lahan: "Sawah Utara",
    pemilik: "Pak Budi",
    hst: 40,
    fase: "vegetatif",
    tingkat_tertinggi: "tinggi",
    menunggu_validasi: 2,
    diperbarui: "2026-10-09T06:00:00+07:00",
  },
];
const AKUN = (id: number, nama: string, role: string, status: string) => ({
  id_user: id,
  nama,
  role,
  status_akun: status,
  username: nama.toLowerCase().replace(" ", "_"),
  email: `${id}@mail.com`,
  no_whatsapp: "081200000000",
});
const AKUN_DAFTAR = [
  AKUN(5, "Admin Utama", "admin", "aktif"),
  AKUN(7, "Bu Sari", "penyuluh", "pending"),
  AKUN(8, "Pak Budi", "petani", "aktif"),
  AKUN(9, "Pak Tono", "petani", "nonaktif"),
];

/* ------------------------------ peralatan ----------------------------- */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

type Penangan = (url: URL, init: RequestInit) => Response | Promise<Response>;
let fetchMock: ReturnType<typeof vi.fn>;
let penangan: Record<string, Penangan>;

function panggilan(metode: string, path: string) {
  return fetchMock.mock.calls
    .map((c) => ({
      url: new URL((c as [string])[0], "http://x"),
      init: (c as [string, RequestInit])[1],
    }))
    .filter((c) => (c.init.method ?? "GET") === metode && c.url.pathname === `/api/v1${path}`);
}
const badan = (metode: string, path: string) =>
  JSON.parse((panggilan(metode, path).at(-1)?.init.body as string) ?? "null");

function render_(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
beforeEach(() => {
  penangan = {
    "GET /lahan": () => json({ data: LAHAN }),
    "GET /lahan/1/prediksi": () => json({ data: PREDIKSI }),
    "GET /lahan/1/jadwal": (u) =>
      json({
        data: u.searchParams.get("aktivitas")
          ? JADWAL.filter((j) => j.aktivitas === u.searchParams.get("aktivitas"))
          : JADWAL,
      }),
    "GET /lahan/1/riwayat": () => json({ data: RIWAYAT }),
    "GET /katalog/hama-penyakit": () => json({ data: KATALOG }),
    "GET /auth/me": () => json({ data: ME }),
    "GET /monitoring/lahan-binaan": () => json({ data: BINAAN }),
    "GET /users": (u) => {
      const role = u.searchParams.get("role");
      const hasil = role ? AKUN_DAFTAR.filter((a) => a.role === role) : AKUN_DAFTAR;
      return json({ data: hasil, meta: { page: 1, per_page: 20, total: hasil.length } });
    },
  };
  fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    const u = new URL(url, "http://x");
    const kunci = `${init.method ?? "GET"} ${u.pathname.replace("/api/v1", "")}`;
    const p = penangan[kunci];
    if (!p)
      return json({ error: { code: "TIDAK_DITEMUKAN", message: `Tidak ada: ${kunci}` } }, 404);
    return p(u, init);
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/* -------------------------------- petani ------------------------------ */

describe("Jadwal Aktivitas", () => {
  it("menampilkan jadwal urut tanggal dengan status berlabel teks dan alasannya", async () => {
    render_(<JadwalPage />);
    const kartu = await screen.findAllByRole("article");
    expect(kartu).toHaveLength(2);
    expect(within(kartu[0] as HTMLElement).getByText("Pemupukan")).toBeTruthy(); // 12 Okt lebih awal
    expect(within(kartu[0] as HTMLElement).getByText("Ditunda")).toBeTruthy();
    expect(within(kartu[0] as HTMLElement).getByText("Hujan lebat diperkirakan")).toBeTruthy();
    expect(within(kartu[1] as HTMLElement).getByText("Siaga")).toBeTruthy();
    expect(within(kartu[1] as HTMLElement).getByText("Menunggu validasi")).toBeTruthy();
  });

  it("filter aktivitas mengirim query ?aktivitas= ke backend", async () => {
    render_(<JadwalPage />);
    await screen.findAllByRole("article");
    await userEvent.click(screen.getByRole("button", { name: "Pemupukan" }));
    expect(await screen.findAllByRole("article")).toHaveLength(1);
    expect(panggilan("GET", "/lahan/1/jadwal").at(-1)?.url.searchParams.get("aktivitas")).toBe(
      "pemupukan",
    );
    await userEvent.click(screen.getByRole("button", { name: "Panen" }));
    expect((await screen.findByRole("status")).textContent).toContain("Tidak ada jadwal panen");
  });

  it("petani tanpa lahan diarahkan menambah lahan", async () => {
    penangan["GET /lahan"] = () => json({ data: [] });
    render_(<JadwalPage />);
    expect(await screen.findByRole("link", { name: "Tambah lahan" })).toBeTruthy();
  });

  it("menampilkan pesan galat dari amplop error kontrak", async () => {
    penangan["GET /lahan/1/jadwal"] = () =>
      json(
        { error: { code: "DATA_CUACA_TIDAK_TERSEDIA", message: "Data cuaca belum tersedia." } },
        503,
      );
    render_(<JadwalPage />);
    expect((await screen.findByRole("alert")).textContent).toContain("Data cuaca belum tersedia.");
  });
});

describe("Hama dan Penyakit", () => {
  it("menampilkan fase, risiko cuaca, penyakit, hama, dan kewaspadaan musiman", async () => {
    render_(<HamaPenyakitPage />);
    expect(await screen.findByText(/Hari ke-38/)).toBeTruthy();
    expect(screen.getByText("Hujan 3 hari berturut-turut")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Blas" })).toBeTruthy();
    expect(screen.getByText("Waspada Blas")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Wereng coklat" })).toBeTruthy();
    expect(screen.getByText(/Waspada tikus di fase generatif/)).toBeTruthy();
  });

  it("tanpa musim tanam aktif menawarkan mencatat musim tanam", async () => {
    penangan["GET /lahan/1/prediksi"] = () => json({ data: { ...PREDIKSI, fase: null } });
    render_(<HamaPenyakitPage />);
    expect(await screen.findByRole("link", { name: "Catat musim tanam" })).toBeTruthy();
  });
});

describe("Tindak Lanjut dan Lapor Serangan", () => {
  it("hanya risiko sedang dan tinggi yang perlu tindak lanjut; pilihan wajib; POST sesuai asumsi", async () => {
    penangan["POST /rekomendasi/310/tindak-lanjut"] = () =>
      json({ data: { id_rekomendasi: 310, tindakan: "sudah_dilakukan" } }, 201);
    render_(<TindakLanjutPage />);
    const kartu = (await screen.findByRole("heading", { name: "Blas", level: 3 })).closest(
      "article",
    ) as HTMLElement;
    expect(screen.queryByRole("heading", { name: "Wereng coklat", level: 3 })).toBeNull();

    await userEvent.click(within(kartu).getByRole("button", { name: "Catat tindak lanjut" }));
    expect(within(kartu).getByRole("alert").textContent).toContain("Pilih salah satu tindakan");
    expect(panggilan("POST", "/rekomendasi/310/tindak-lanjut")).toHaveLength(0);

    await userEvent.click(within(kartu).getByRole("radio", { name: /Sudah saya lakukan/ }));
    await userEvent.type(within(kartu).getByLabelText(/Catatan/), "Semprot pagi");
    await userEvent.click(within(kartu).getByRole("button", { name: "Catat tindak lanjut" }));
    expect((await within(kartu).findByRole("status")).textContent).toContain("tercatat");
    expect(badan("POST", "/rekomendasi/310/tindak-lanjut")).toEqual({
      tindakan: "sudah_dilakukan",
      catatan: "Semprot pagi",
    });
  });

  it("lapor serangan: keparahan wajib, lalu POST ke /lahan/{id}/laporan-serangan", async () => {
    penangan["POST /lahan/1/laporan-serangan"] = () =>
      json({ data: { id_laporan: 3, id_lahan: 1 } }, 201);
    render_(<TindakLanjutPage />);
    await screen.findByRole("heading", { name: "Lapor serangan" });

    await userEvent.click(screen.getByRole("button", { name: "Kirim laporan" }));
    expect(await screen.findByText("Pilih tingkat keparahan.")).toBeTruthy();
    expect(panggilan("POST", "/lahan/1/laporan-serangan")).toHaveLength(0);

    await userEvent.click(screen.getByRole("radio", { name: "Berat" }));
    await userEvent.type(screen.getByLabelText(/Perkiraan luas terdampak/), "15");
    await userEvent.click(screen.getByRole("button", { name: "Kirim laporan" }));
    expect((await screen.findByText(/Laporan serangan tersimpan/)).textContent).toBeTruthy();
    const b = badan("POST", "/lahan/1/laporan-serangan");
    expect(b).toMatchObject({ kode: "blas", keparahan: "berat", luas_terdampak_persen: 15 });
    expect(b.tanggal_ditemukan).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("luas terdampak di atas 100 ditolak di formulir", async () => {
    render_(<TindakLanjutPage />);
    await screen.findByRole("heading", { name: "Lapor serangan" });
    await userEvent.click(screen.getByRole("radio", { name: "Ringan" }));
    await userEvent.type(screen.getByLabelText(/Perkiraan luas terdampak/), "150");
    await userEvent.click(screen.getByRole("button", { name: "Kirim laporan" }));
    expect(await screen.findByText("Luas terdampak maksimal 100")).toBeTruthy();
  });
});

describe("Riwayat dan tren", () => {
  it("menampilkan grafik (dengan tabel data), laporan serangan, dan koreksi; rentang hari dikirim", async () => {
    render_(<RiwayatPage />);
    expect(await screen.findByRole("img", { name: /Grafik garis tren/ })).toBeTruthy();
    expect(screen.getByText(/Ringan, 2 Oktober 2026/)).toBeTruthy();
    expect(screen.getByText(/Diubah penyuluh/)).toBeTruthy();
    expect(screen.getByText("Catatan: Sesuaikan dosis")).toBeTruthy();
    expect(panggilan("GET", "/lahan/1/riwayat").at(-1)?.url.searchParams.get("hari")).toBe("30");

    await userEvent.click(screen.getByRole("button", { name: "60 hari" }));
    await screen.findByRole("img", { name: /Grafik garis tren/ });
    expect(panggilan("GET", "/lahan/1/riwayat").at(-1)?.url.searchParams.get("hari")).toBe("60");
  });
});

describe("Kenali Hama dan Penyakit", () => {
  it("cek gejala mengurutkan kemungkinan dan menyertakan peringatan bukan diagnosis", async () => {
    render_(<KenaliPage />);
    await userEvent.click(await screen.findByRole("checkbox", { name: "Bercak belah ketupat" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Leher malai patah" }));
    await userEvent.click(screen.getByRole("button", { name: "Cocokkan gejala" }));
    const hasil = await screen.findByText(/2 dari 2 gejala cocok/);
    expect(hasil.closest("li")?.textContent).toContain("Blas");
    expect(screen.getByText(/bukan diagnosis/)).toBeTruthy();
  });

  it("tombol Cocokkan nonaktif sebelum ada gejala dipilih; pencarian dan filter katalog bekerja", async () => {
    render_(<KenaliPage />);
    const tombol = await screen.findByRole("button", { name: "Cocokkan gejala" });
    expect((tombol as HTMLButtonElement).disabled).toBe(true);

    await userEvent.type(screen.getByLabelText("Cari nama"), "tikus");
    expect(screen.queryByText("Blas")).toBeNull();
    expect(screen.getByText("Tikus sawah")).toBeTruthy();
    await userEvent.clear(screen.getByLabelText("Cari nama"));
    await userEvent.click(screen.getByRole("button", { name: "Penyakit" }));
    expect(screen.queryByText("Tikus sawah")).toBeNull();
  });
});

describe("Profil", () => {
  it("nomor WhatsApp tidak valid ditolak; yang valid dikirim lewat PATCH /auth/me", async () => {
    penangan["PATCH /auth/me"] = () => json({ data: { ...ME, nama: "Pak Subur Jaya" } });
    render_(<ProfilPage />);
    const wa = await screen.findByLabelText("Nomor WhatsApp");
    await userEvent.clear(wa);
    await userEvent.type(wa, "12345");
    await userEvent.click(screen.getByRole("button", { name: "Simpan profil" }));
    expect(await screen.findByText(/Nomor WhatsApp tidak valid/)).toBeTruthy();
    expect(panggilan("PATCH", "/auth/me")).toHaveLength(0);

    await userEvent.clear(wa);
    await userEvent.type(wa, "0812 3456 7899");
    const nama = screen.getByLabelText("Nama lengkap");
    await userEvent.clear(nama);
    await userEvent.type(nama, "Pak Subur Jaya");
    await userEvent.click(screen.getByRole("button", { name: "Simpan profil" }));
    expect((await screen.findByText(/Profil tersimpan/)).textContent).toContain("masuk kembali");
    expect(badan("PATCH", "/auth/me")).toEqual({
      nama: "Pak Subur Jaya",
      no_whatsapp: "081234567899",
    });
  });

  it("ganti kata sandi mewajibkan kata sandi lama", async () => {
    penangan["PATCH /auth/me"] = () => json({ data: ME });
    render_(<ProfilPage />);
    await userEvent.type(await screen.findByLabelText("Kata sandi baru"), "BaruRahasia1");
    await userEvent.click(screen.getByRole("button", { name: "Ganti kata sandi" }));
    expect(await screen.findByText(/Kata sandi lama wajib diisi/)).toBeTruthy();
    expect(panggilan("PATCH", "/auth/me")).toHaveLength(0);

    await userEvent.type(screen.getByLabelText("Kata sandi lama"), "lama12345");
    await userEvent.click(screen.getByRole("button", { name: "Ganti kata sandi" }));
    expect(await screen.findByText("Kata sandi diganti.")).toBeTruthy();
    expect(badan("PATCH", "/auth/me")).toEqual({
      password_lama: "lama12345",
      password_baru: "BaruRahasia1",
    });
  });
});

/* ------------------------------- penyuluh ----------------------------- */

describe("Monitoring lahan binaan", () => {
  it("urut dari risiko tertinggi, ada tautan riwayat, filter tingkat risiko", async () => {
    render_(<MonitoringPage />);
    const kartu = await screen.findAllByRole("article");
    expect(within(kartu[0] as HTMLElement).getByText("Sawah Utara")).toBeTruthy();
    expect(within(kartu[0] as HTMLElement).getByText("Risiko tinggi")).toBeTruthy();
    expect(within(kartu[0] as HTMLElement).getByText("Vegetatif, 40 HST")).toBeTruthy();
    expect(
      within(kartu[0] as HTMLElement)
        .getByRole("link", { name: "Lihat riwayat Sawah Utara" })
        .getAttribute("href"),
    ).toBe("/dashboard/monitoring/1");
    expect(
      within(kartu[0] as HTMLElement).getByRole("link", { name: "Buka antrean" }),
    ).toBeTruthy();
    expect(
      within(kartu[1] as HTMLElement).queryByRole("link", { name: "Buka antrean" }),
    ).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Risiko rendah" }));
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText("Sawah Selatan")).toBeTruthy();
  });

  it("belum ada lahan binaan menjelaskan peran admin", async () => {
    penangan["GET /monitoring/lahan-binaan"] = () => json({ data: [] });
    render_(<MonitoringPage />);
    expect((await screen.findByRole("status")).textContent).toContain(
      "Admin menentukan lahan binaan",
    );
  });

  it("riwayat per lahan binaan: judul dari nama lahan, grafik, laporan petani", async () => {
    render_(<RiwayatBinaanPage />);
    expect(await screen.findByRole("heading", { name: "Riwayat Sawah Utara" })).toBeTruthy();
    expect(await screen.findByRole("img", { name: /Grafik garis tren/ })).toBeTruthy();
    expect(screen.getByText(/Milik Pak Budi/)).toBeTruthy();
    expect(screen.getByText(/Ringan, 2 Oktober 2026/)).toBeTruthy();
  });
});

/* --------------------------------- admin ------------------------------ */

describe("Kelola Akun", () => {
  it("menampilkan akun dengan peran dan status berlabel teks; admin tidak bisa kunci atau hapus dirinya", async () => {
    render_(<KelolaAkunPage />);
    expect(await screen.findByText("Bu Sari")).toBeTruthy();
    const tabel = screen.getByRole("table");
    expect(within(tabel).getByText("Menunggu persetujuan")).toBeTruthy();
    expect(within(tabel).getByText("Terkunci")).toBeTruthy();
    await screen.findByRole("button", { name: "Ubah Admin Utama" });
    expect(screen.queryByRole("button", { name: "Hapus Admin Utama" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Kunci akun Admin Utama" })).toBeNull();
    expect(screen.getByRole("button", { name: "Hapus Pak Budi" })).toBeTruthy();
  });

  it("filter peran dikirim sebagai ?role= dan kembali ke halaman 1", async () => {
    render_(<KelolaAkunPage />);
    await screen.findByText("Bu Sari");
    await userEvent.click(screen.getByRole("button", { name: "Petani" }));
    await screen.findByText("Pak Budi");
    expect(screen.queryByText("Bu Sari")).toBeNull();
    const u = panggilan("GET", "/users").at(-1)?.url;
    expect(u?.searchParams.get("role")).toBe("petani");
    expect(u?.searchParams.get("page")).toBe("1");

    await userEvent.click(screen.getByRole("button", { name: "Terkunci" }));
    expect(panggilan("GET", "/users").at(-1)?.url.searchParams.get("status_akun")).toBe("nonaktif");
  });

  it("setujui penyuluh dengan memilih lahan binaan -> PATCH /users/{id}/approve memuat lahan_ids", async () => {
    penangan["PATCH /users/7/approve"] = () => json({ data: { id_user: 7, status_akun: "aktif" } });
    render_(<KelolaAkunPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Setujui Bu Sari" }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /Sawah Utara/ }));
    await userEvent.click(screen.getByRole("button", { name: "Setujui akun" }));
    expect((await screen.findByText(/Akun Bu Sari disetujui/)).textContent).toBeTruthy();
    expect(badan("PATCH", "/users/7/approve")).toEqual({ keputusan: "setujui", lahan_ids: [1] });
  });

  it("tolak penyuluh mengirim keputusan tolak tanpa lahan", async () => {
    penangan["PATCH /users/7/approve"] = () =>
      json({ data: { id_user: 7, status_akun: "ditolak" } });
    render_(<KelolaAkunPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Tolak Bu Sari" }));
    expect((await screen.findByText("Akun Bu Sari ditolak.")).textContent).toBeTruthy();
    expect(badan("PATCH", "/users/7/approve")).toEqual({ keputusan: "tolak", lahan_ids: [] });
  });

  it("kunci dan buka kunci akun lewat PATCH status_akun", async () => {
    penangan["PATCH /users/8"] = () =>
      json({ data: { ...AKUN_DAFTAR[2], status_akun: "nonaktif" } });
    penangan["PATCH /users/9"] = () => json({ data: { ...AKUN_DAFTAR[3], status_akun: "aktif" } });
    render_(<KelolaAkunPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Kunci akun Pak Budi" }));
    expect((await screen.findByText("Akun Pak Budi dikunci.")).textContent).toBeTruthy();
    expect(badan("PATCH", "/users/8")).toEqual({ status_akun: "nonaktif" });

    await userEvent.click(screen.getByRole("button", { name: "Buka kunci Pak Tono" }));
    expect((await screen.findByText("Kunci akun Pak Tono dibuka.")).textContent).toBeTruthy();
    expect(badan("PATCH", "/users/9")).toEqual({ status_akun: "aktif" });
  });

  it("hapus akun meminta konfirmasi lalu DELETE /users/{id}", async () => {
    penangan["DELETE /users/8"] = () => new Response(null, { status: 204 });
    render_(<KelolaAkunPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Hapus Pak Budi" }));
    expect(panggilan("DELETE", "/users/8")).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Ya, hapus" }));
    expect((await screen.findByText("Akun Pak Budi dihapus.")).textContent).toBeTruthy();
    expect(panggilan("DELETE", "/users/8")).toHaveLength(1);
  });

  it("tambah akun: validasi formulir, lalu POST /users; duplikat 409 ditampilkan", async () => {
    penangan["POST /users"] = () =>
      json({ error: { code: "DUPLIKAT", message: "Username sudah dipakai.", details: {} } }, 409);
    render_(<KelolaAkunPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Tambah akun" }));
    const form = await screen.findByRole("form", { name: "Tambah akun" });

    await userEvent.click(within(form).getByRole("button", { name: "Buat akun" }));
    expect(await within(form).findByText("Nama minimal 3 karakter")).toBeTruthy();
    expect(panggilan("POST", "/users")).toHaveLength(0);

    await userEvent.type(within(form).getByLabelText("Nama lengkap"), "Pak Penyuluh");
    await userEvent.type(within(form).getByLabelText("Username"), "pak_p");
    await userEvent.type(within(form).getByLabelText("Email"), "p@mail.com");
    await userEvent.type(within(form).getByLabelText("Nomor WhatsApp"), "081234567890");
    await userEvent.type(within(form).getByLabelText("Kata sandi awal"), "Rahasia123");
    await userEvent.click(within(form).getByRole("button", { name: "Buat akun" }));
    expect((await within(form).findByRole("alert")).textContent).toContain(
      "Username sudah dipakai.",
    );
    expect(badan("POST", "/users")).toMatchObject({
      username: "pak_p",
      role: "penyuluh",
      no_whatsapp: "081234567890",
    });
  });

  it("ubah akun mengirim hanya data diri yang valid", async () => {
    penangan["PATCH /users/8"] = () => json({ data: AKUN_DAFTAR[2] });
    render_(<KelolaAkunPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Ubah Pak Budi" }));
    const form = await screen.findByRole("form", { name: "Ubah akun Pak Budi" });
    const nama = within(form).getByLabelText("Nama lengkap");
    await userEvent.clear(nama);
    await userEvent.type(nama, "Pak Budi Santoso");
    await userEvent.click(within(form).getByRole("button", { name: "Simpan perubahan" }));
    expect((await screen.findByText("Akun Pak Budi diperbarui.")).textContent).toBeTruthy();
    expect(badan("PATCH", "/users/8")).toMatchObject({ nama: "Pak Budi Santoso" });
  });
});
