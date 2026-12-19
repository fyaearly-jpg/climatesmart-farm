// components/modules/navLinks.ts — daftar menu per peran, dipakai SidebarNav (desktop) dan BottomNav (ponsel).

import type { Role } from "@/lib/schemas";

export interface NavLink {
  href: string;
  label: string;
  icon: string;
  /** Tampil langsung di bottom navigation; sisanya masuk menu "Lainnya". */
  utama?: boolean;
}

export const linksByRole: Record<Role, NavLink[]> = {
  petani: [
    { href: "/dashboard", label: "Dashboard", icon: "🏠", utama: true },
    { href: "/dashboard/jadwal", label: "Jadwal Aktivitas", icon: "📅", utama: true },
    { href: "/dashboard/hama-penyakit", label: "Hama dan Penyakit", icon: "🐛", utama: true },
    { href: "/dashboard/notifikasi", label: "Kotak Masuk", icon: "🔔", utama: true },
    { href: "/dashboard/musim-tanam", label: "Musim Tanam", icon: "🌾" },
    { href: "/dashboard/simulasi", label: "Simulasi Tanam", icon: "🧪" },
    { href: "/dashboard/riwayat", label: "Riwayat dan Tren", icon: "📈" },
    { href: "/dashboard/tindak-lanjut", label: "Tindak Lanjut", icon: "📝" },
    { href: "/dashboard/kenali", label: "Kenali Hama dan Penyakit", icon: "🔎" },
    { href: "/dashboard/lahan", label: "Lahan Saya", icon: "📍" },
    { href: "/dashboard/profil", label: "Profil", icon: "👤" },
  ],
  penyuluh: [
    { href: "/dashboard", label: "Dashboard", icon: "🏠", utama: true },
    { href: "/dashboard/validasi", label: "Antrean Validasi", icon: "✅", utama: true },
    { href: "/dashboard/monitoring", label: "Monitoring Lahan", icon: "🗺️", utama: true },
    { href: "/dashboard/profil", label: "Profil", icon: "👤", utama: true },
  ],
  admin: [
    { href: "/dashboard", label: "Dashboard", icon: "🏠", utama: true },
    { href: "/dashboard/admin", label: "Kelola Akun", icon: "👥", utama: true },
    { href: "/dashboard/profil", label: "Profil", icon: "👤", utama: true },
  ],
};

/** "/dashboard" hanya aktif di halaman itu sendiri; menu lain juga aktif di sub-halamannya. */
export function menuAktif(href: string, pathname: string): boolean {
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
