// tests/actions-penyuluh.test.ts
// Server action pendaftaran penyuluh: tanpa lahan, tanpa login otomatis, status pending.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ set: vi.fn(), delete: vi.fn() }) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/session", () => ({
  startSession: vi.fn(),
  endSession: vi.fn(),
  getSession: async () => null,
}));

import { registerPenyuluhAction } from "@/lib/actions";

const fetchMock = vi.fn();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function form(isi: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(isi)) f.set(k, v);
  return f;
}
async function tujuan(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    const m = /^REDIRECT:(.*)$/.exec((e as Error).message);
    if (m?.[1] !== undefined) return m[1];
    throw e;
  }
  throw new Error("action tidak melakukan redirect");
}

const ISI = {
  nama: "Bu Penyuluh",
  username: "bu_penyuluh",
  email: "bu@mail.com",
  password: "rahasia123",
  no_whatsapp: "0812 3456 7890",
};

beforeEach(() => {
  vi.stubEnv("BACKEND_URL", "http://backend.test");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("registerPenyuluhAction", () => {
  it("memanggil /auth/register-penyuluh tanpa lahan, lalu ke login dengan info menunggu", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ data: { id_user: 9, role: "penyuluh", status_akun: "pending" } }, 201),
    );
    expect(await tujuan(registerPenyuluhAction(form(ISI)))).toBe("/login?info=penyuluh-menunggu");

    expect(fetchMock).toHaveBeenCalledTimes(1); // tidak ada login otomatis
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://backend.test/api/v1/auth/register-penyuluh");
    const body = JSON.parse(init.body as string);
    expect(body).toEqual({ ...ISI, no_whatsapp: "081234567890" });
    expect(body).not.toHaveProperty("lahan");
  });

  it("data tidak valid ditolak sebelum memanggil backend", async () => {
    const url = await tujuan(registerPenyuluhAction(form({ ...ISI, password: "pendek" })));
    expect(url.startsWith("/register-penyuluh?error=")).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("galat backend (duplikat) kembali ke formulir dengan pesannya", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ error: { code: "DUPLIKAT", message: "Username sudah dipakai.", details: {} } }, 409),
    );
    const url = await tujuan(registerPenyuluhAction(form(ISI)));
    expect(url.startsWith("/register-penyuluh?error=")).toBe(true);
    expect(decodeURIComponent(url.split("error=")[1] ?? "")).toBe("Username sudah dipakai.");
  });
});
