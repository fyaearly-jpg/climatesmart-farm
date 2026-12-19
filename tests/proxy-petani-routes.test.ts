// tests/proxy-petani-routes.test.ts
// proxy.ts: halaman petani (simulasi, musim tanam, notifikasi, lahan) hanya untuk peran petani.

import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import type { Role } from "@/lib/schemas";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session-core";
import { proxy } from "@/proxy";

function minta(path: string, role?: Role) {
  const headers = new Headers();
  if (role) headers.set("cookie", `${SESSION_COOKIE}=${createSessionToken(role, "Uji")}`);
  return proxy(new NextRequest(`http://app.test${path}`, { headers }));
}

describe.each([
  "/dashboard/simulasi",
  "/dashboard/musim-tanam",
  "/dashboard/notifikasi",
  "/dashboard/lahan",
  "/dashboard/tambah-lahan",
  "/dashboard/jadwal",
  "/dashboard/hama-penyakit",
  "/dashboard/riwayat",
  "/dashboard/tindak-lanjut",
  "/dashboard/kenali",
])("proxy %s", (path) => {
  it("petani diizinkan", () => {
    const res = minta(path, "petani");
    expect(res.headers.get("location")).toBeNull();
  });

  it.each(["penyuluh", "admin"] as const)("%s dialihkan ke /dashboard?denied=petani", (role) => {
    const res = minta(path, role);
    const lokasi = new URL(res.headers.get("location") ?? "http://kosong");
    expect(lokasi.pathname).toBe("/dashboard");
    expect(lokasi.searchParams.get("denied")).toBe("petani");
  });

  it("tanpa sesi dialihkan ke /login dengan parameter next", () => {
    const lokasi = new URL(minta(path).headers.get("location") ?? "http://kosong");
    expect(lokasi.pathname).toBe("/login");
    expect(lokasi.searchParams.get("next")).toBe(path);
  });
});

describe("proxy: aturan lama tetap berlaku", () => {
  it("validasi hanya penyuluh, admin hanya admin", () => {
    expect(
      new URL(
        minta("/dashboard/validasi", "petani").headers.get("location") ?? "http://x",
      ).searchParams.get("denied"),
    ).toBe("penyuluh");
    expect(
      new URL(
        minta("/dashboard/admin", "petani").headers.get("location") ?? "http://x",
      ).searchParams.get("denied"),
    ).toBe("admin");
    expect(minta("/dashboard/validasi", "penyuluh").headers.get("location")).toBeNull();
  });
});

describe("proxy /dashboard/monitoring dan /dashboard/profil", () => {
  it("monitoring: penyuluh diizinkan, petani dan admin dialihkan", () => {
    expect(minta("/dashboard/monitoring", "penyuluh").headers.get("location")).toBeNull();
    expect(minta("/dashboard/monitoring/12", "penyuluh").headers.get("location")).toBeNull();
    for (const role of ["petani", "admin"] as const) {
      const lokasi = new URL(
        minta("/dashboard/monitoring", role).headers.get("location") ?? "http://kosong",
      );
      expect(lokasi.searchParams.get("denied")).toBe("penyuluh");
    }
  });

  it("profil: semua peran diizinkan", () => {
    for (const role of ["petani", "penyuluh", "admin"] as const) {
      expect(minta("/dashboard/profil", role).headers.get("location")).toBeNull();
    }
  });
});
