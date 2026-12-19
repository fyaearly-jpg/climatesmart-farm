"use client";

// components/ui/FilterChips.tsx — baris tombol filter (aria-pressed), gaya sama dengan filter Kotak Masuk.

export interface FilterChipsProps<T extends string> {
  label: string;
  options: { nilai: T; teks: string }[];
  value: T;
  onChange: (v: T) => void;
}

export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: FilterChipsProps<T>) {
  return (
    <fieldset className="flex min-w-0 flex-wrap items-center gap-2 border-0 p-0" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.nilai}
          type="button"
          aria-pressed={value === o.nilai}
          onClick={() => onChange(o.nilai)}
          className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
            value === o.nilai
              ? "border-brand-600 bg-brand-600 text-white"
              : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-white/20 dark:bg-transparent dark:text-stone-200 dark:hover:bg-white/10"
          }`}
        >
          {o.teks}
        </button>
      ))}
    </fieldset>
  );
}
