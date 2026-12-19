// components/modules/BottomNav.tsx
//
// Navigasi bawah untuk ponsel (di bawah breakpoint md; sidebar muncul mulai md). Empat menu
// utama tampil langsung, sisanya ada di lembar "Lainnya". Ikon selalu disertai teks label.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Role } from "@/lib/schemas";
import { linksByRole, menuAktif } from "./navLinks";

const kelasItem =
  "flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 py-2 text-[11px] font-medium leading-tight transition";

export function BottomNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const [lainnyaBuka, setLainnyaBuka] = useState(false);
  const semua = linksByRole[role];
  const utama = semua.filter((l) => l.utama);
  const lainnya = semua.filter((l) => !l.utama);
  const lainnyaAktif = lainnya.some((l) => menuAktif(l.href, pathname));

  // Lembar ditutup setiap kali pindah halaman.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname sengaja menjadi pemicu
  useEffect(() => {
    setLainnyaBuka(false);
  }, [pathname]);

  return (
    <>
      {lainnyaBuka && (
        <div
          id="menu-lainnya"
          className="fixed inset-x-0 bottom-[3.75rem] z-30 border-t border-stone-200 bg-white p-3 shadow-2xl md:hidden dark:border-white/10 dark:bg-stone-900"
        >
          <ul className="grid grid-cols-2 gap-1">
            {lainnya.map((link) => {
              const aktif = menuAktif(link.href, pathname);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={aktif ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      aktif
                        ? "bg-gradient-to-r from-brand-500 to-brand-700 text-white"
                        : "text-stone-700 hover:bg-brand-50 dark:text-stone-200 dark:hover:bg-white/10"
                    }`}
                  >
                    <span aria-hidden="true">{link.icon}</span>
                    <span>{link.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-white/10 dark:bg-stone-900/95"
      >
        {utama.map((link) => {
          const aktif = menuAktif(link.href, pathname);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={aktif ? "page" : undefined}
              className={`${kelasItem} ${aktif ? "text-brand-700 dark:text-brand-300" : "text-stone-600 dark:text-stone-300"}`}
            >
              <span aria-hidden="true" className="text-lg">
                {link.icon}
              </span>
              <span className="w-full truncate text-center">{link.label}</span>
            </Link>
          );
        })}
        {lainnya.length > 0 && (
          <button
            type="button"
            aria-expanded={lainnyaBuka}
            aria-controls="menu-lainnya"
            onClick={() => setLainnyaBuka((v) => !v)}
            className={`${kelasItem} ${lainnyaAktif || lainnyaBuka ? "text-brand-700 dark:text-brand-300" : "text-stone-600 dark:text-stone-300"}`}
          >
            <span aria-hidden="true" className="text-lg">
              ⋯
            </span>
            <span>Lainnya</span>
          </button>
        )}
      </nav>
    </>
  );
}
