// components/ui/Field.tsx — kolom isian dengan label, bantuan, dan pesan galat (dari halaman Lahan Saya).

import { kelasInput, kelasLabel, redup } from "./styles";

export interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  galat?: string | undefined;
  placeholder?: string;
  inputMode?: "text" | "decimal" | "tel" | "email";
  type?: string;
  autoComplete?: string;
  hint?: string;
}

export function Field({
  id,
  label,
  value,
  onChange,
  galat,
  placeholder,
  inputMode = "text",
  type = "text",
  autoComplete = "off",
  hint,
}: FieldProps) {
  const deskripsi = [galat ? `${id}-galat` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={kelasLabel}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        inputMode={inputMode}
        className={kelasInput}
        value={value}
        placeholder={placeholder}
        aria-invalid={Boolean(galat)}
        aria-describedby={deskripsi || undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && (
        <p id={`${id}-hint`} className={`text-xs ${redup}`}>
          {hint}
        </p>
      )}
      {galat && (
        <p id={`${id}-galat`} role="alert" className="text-xs text-red-600 dark:text-red-400">
          {galat}
        </p>
      )}
    </div>
  );
}
