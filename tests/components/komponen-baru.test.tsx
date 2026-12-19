// @vitest-environment jsdom
//
// tests/components/komponen-baru.test.tsx
// ReasonList, ActionButtons, InboxList, RiskChart, BottomNav, CoordinatePicker.

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const rute = vi.hoisted(() => ({ pathname: "/dashboard" }));
vi.mock("next/navigation", () => ({ usePathname: () => rute.pathname }));

import { ActionButtons } from "@/components/ActionButtons";
import { CoordinatePicker, type NilaiKoordinat } from "@/components/CoordinatePicker";
import { InboxList } from "@/components/InboxList";
import { BottomNav } from "@/components/modules/BottomNav";
import { ReasonList } from "@/components/ReasonList";
import { RiskChart } from "@/components/RiskChart";
import type { Notifikasi } from "@/lib/schemas";

beforeAll(() => {
  // Recharts memakai ResizeObserver; jsdom belum punya.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(cleanup);

describe("ReasonList", () => {
  it("menampilkan judul bawaan dan semua alasan", () => {
    render(<ReasonList alasan={["Hujan 3 hari", "RH di atas 90%"]} />);
    expect(screen.getByText("Faktor pemicu")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});

describe("ActionButtons", () => {
  it("memanggil onAksi dengan aksi yang benar dan memuat konteks di nama tombol", async () => {
    const onAksi = vi.fn();
    render(<ActionButtons konteks="Blas, Sawah Utara" onAksi={onAksi} />);
    await userEvent.click(screen.getByRole("button", { name: "Tolak Blas, Sawah Utara" }));
    await userEvent.click(screen.getByRole("button", { name: "Setujui Blas, Sawah Utara" }));
    await userEvent.click(screen.getByRole("button", { name: "Ubah Blas, Sawah Utara" }));
    expect(onAksi.mock.calls.map((c) => c[0])).toEqual(["tolak", "setujui", "ubah"]);
  });
});

describe("InboxList", () => {
  const N = (id: number, dibaca: boolean): Notifikasi =>
    ({
      id_notifikasi: id,
      id_rekomendasi: 1,
      tahap: "waspada",
      pesan: `Pesan ${id}`,
      tanggal: "2026-10-09",
      status_kirim: "terkirim",
      dibaca,
    }) as Notifikasi;

  it("hanya notifikasi belum dibaca yang punya tombol, dan tombolnya memanggil onBaca", async () => {
    const onBaca = vi.fn();
    render(<InboxList items={[N(5, false), N(6, true)]} onBaca={onBaca} />);
    const tombol = screen.getAllByRole("button");
    expect(tombol).toHaveLength(1);
    await userEvent.click(tombol[0] as HTMLElement);
    expect(onBaca).toHaveBeenCalledWith(5);
  });
});

describe("RiskChart", () => {
  it("tanpa data menampilkan keadaan kosong", () => {
    render(<RiskChart titik={[]} />);
    expect(screen.getByRole("status").textContent).toContain("Belum ada data riwayat");
  });

  it("menyediakan tabel data untuk pembaca layar", () => {
    render(
      <RiskChart
        titik={[
          {
            tanggal: "2026-10-01",
            skor: { blas: 0.2, wereng_coklat: 0.8 },
            tingkat_tertinggi: "tinggi",
          },
          { tanggal: "2026-10-02", skor: { blas: 0.5 }, tingkat_tertinggi: "sedang" },
        ]}
      />,
    );
    expect(screen.getByRole("img", { name: /Grafik garis tren/ })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Wereng coklat" })).toBeTruthy();
    expect(screen.getByRole("cell", { name: "80%" })).toBeTruthy();
    expect(screen.getAllByRole("cell", { name: "-" })).toHaveLength(1);
  });
});

describe("BottomNav", () => {
  it("petani: empat menu utama + Lainnya yang membuka sisa menu", async () => {
    rute.pathname = "/dashboard/jadwal";
    // biome-ignore lint/a11y/useValidAriaRole: `role` di sini prop peran pengguna, bukan role ARIA
    render(<BottomNav role="petani" />);
    const nav = screen.getByRole("navigation", { name: "Navigasi bawah" });
    expect(nav.querySelectorAll("a")).toHaveLength(4);
    expect(
      screen.getByRole("link", { name: /Jadwal Aktivitas/ }).getAttribute("aria-current"),
    ).toBe("page");

    expect(screen.queryByRole("link", { name: /Lahan Saya/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Lainnya/ }));
    expect(screen.getByRole("link", { name: /Lahan Saya/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Kenali Hama dan Penyakit/ })).toBeTruthy();
  });

  it("admin: semua menu muat di bar, tanpa tombol Lainnya", () => {
    rute.pathname = "/dashboard/admin";
    // biome-ignore lint/a11y/useValidAriaRole: `role` di sini prop peran pengguna, bukan role ARIA
    render(<BottomNav role="admin" />);
    expect(screen.getByRole("link", { name: /Kelola Akun/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Lainnya/ })).toBeNull();
  });
});

describe("CoordinatePicker", () => {
  function Wadah() {
    const [n, setN] = useState<NilaiKoordinat>({ lat: "", lon: "" });
    return <CoordinatePicker idPrefix="t" nilai={n} onChange={setN} />;
  }

  it("menempel koordinat dari Google Maps mengisi lintang dan bujur lalu menampilkan tautan peta", async () => {
    render(<Wadah />);
    await userEvent.click(screen.getByLabelText(/Tempel koordinat/));
    await userEvent.paste("-7.6298, 111.5239");
    expect((screen.getByLabelText("Latitude") as HTMLInputElement).value).toBe("-7.6298");
    expect((screen.getByLabelText("Longitude") as HTMLInputElement).value).toBe("111.5239");
    const tautan = screen.getByRole("link", { name: /di peta/ });
    expect(tautan.getAttribute("href")).toBe("https://www.google.com/maps?q=-7.6298,111.5239");
  });

  it("format tempel yang salah menampilkan pesan dan tidak mengubah isian", async () => {
    render(<Wadah />);
    await userEvent.click(screen.getByLabelText(/Tempel koordinat/));
    await userEvent.paste("bukan koordinat");
    expect((await screen.findByRole("alert")).textContent).toContain("Format tidak dikenali");
    expect((screen.getByLabelText("Latitude") as HTMLInputElement).value).toBe("");
  });
});
