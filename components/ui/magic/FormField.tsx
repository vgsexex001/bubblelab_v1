"use client";

import { useState, type InputHTMLAttributes } from "react";

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export function FormField({ label, hint, className = "", type, ...props }: FormFieldProps) {
  return (
    <label className="block w-full">
      <span className="sr-only">{label}</span>
      <input
        type={type}
        placeholder={label}
        className={`mt-3 w-full rounded-2xl border border-violet-400/25 bg-[#12061f]/90 px-4 py-3.5 text-base text-white placeholder:text-violet-200/40 focus:border-violet-300/50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 ${className}`}
        {...props}
      />
      {hint && <span className="mt-1 block text-xs text-violet-200/50">{hint}</span>}
    </label>
  );
}

export function PasswordField(props: Omit<FormFieldProps, "type">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <FormField {...props} type={show ? "text" : "password"} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-4 top-[calc(50%+6px)] -translate-y-1/2 text-violet-200/60 text-sm"
        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
      >
        {show ? "Ocultar" : "Ver"}
      </button>
    </div>
  );
}