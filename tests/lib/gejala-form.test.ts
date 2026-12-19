import { describe, expect, it } from "vitest";
import { parseKoordinatTempel } from "@/lib/form";
import { cocokkanGejala, daftarGejala } from "@/lib/gejala";
import type { KatalogItem } from "@/lib/schemas.should";

const K = (kode: string, gejala: string[]): KatalogItem => ({
  kode,
  nama: kode,
  jenis: "penyakit",
  ringkasan: "",
  gejala,
  pemicu: [],
  pengendalian: [],
});
const KATALOG = [
  K("blas", ["Bercak belah ketupat", "Leher malai patah"]),
  K("kresek", ["Daun mengering dari ujung", "Bercak belah ketupat", "Tepi daun bergelombang"]),
  K("tikus", ["Batang terpotong miring"]),
];

describe("lib/gejala", () => {
  it("daftarGejala: unik dan terurut", () => {
    const d = daftarGejala(KATALOG);
    expect(d).toHaveLength(5);
    expect([...d].sort((a, b) => a.localeCompare(b, "id"))).toEqual(d);
  });

  it("cocokkanGejala: urut dari paling banyak cocok, buang yang nol", () => {
    const h = cocokkanGejala(KATALOG, ["Bercak belah ketupat", "Leher malai patah"]);
    expect(h.map((x) => x.item.kode)).toEqual(["blas", "kresek"]);
    expect(h[0]?.cocok).toHaveLength(2);
    expect(h[0]?.proporsi).toBe(1);
    expect(cocokkanGejala(KATALOG, [])).toEqual([]);
  });
});

describe("parseKoordinatTempel", () => {
  it.each([
    ["-7.6298, 111.5239", { lat: -7.6298, lon: 111.5239 }],
    ["-7.6298 111.5239", { lat: -7.6298, lon: 111.5239 }],
    ["  -7.6298;111.5239 ", { lat: -7.6298, lon: 111.5239 }],
  ])("membaca %s", (teks, hasil) => {
    expect(parseKoordinatTempel(teks)).toEqual(hasil);
  });

  it.each(["", "abc", "-7.6298", "95, 111", "-7, 200", "1,2,3"])("menolak %j", (teks) => {
    expect(parseKoordinatTempel(teks)).toBeNull();
  });
});
