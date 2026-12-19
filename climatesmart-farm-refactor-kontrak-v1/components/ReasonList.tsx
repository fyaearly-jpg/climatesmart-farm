// components/ReasonList.tsx
// Daftar faktor pemicu (NFR-08: setiap prediksi wajib punya alasan). Dipakai kartu prediksi,
// antrean validasi, dan halaman hama dan penyakit, supaya tampilannya seragam.

export interface ReasonListProps {
  alasan: string[];
  judul?: string;
  className?: string;
}

export function ReasonList({ alasan, judul = "Faktor pemicu", className = "" }: ReasonListProps) {
  return (
    <section className={`min-w-0 ${className}`}>
      <h4 className="text-sm font-medium text-slate-900">{judul}</h4>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-800">
        {alasan.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
    </section>
  );
}
