"use client";

import Image from "next/image";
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
        className={`mt-3 w-full rounded-2xl border border-violet-400/25 bg-[#12061f]/90 px-4 py-3.5 text-base text-white shadow-[inset_0_2px_8px_rgba(0,0,0,0.35)] placeholder:text-violet-200/45 focus:border-violet-300/55 focus:outline-none focus:ring-2 focus:ring-violet-500/35 ${className}`}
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
      <FormField {...props} type={show ? "text" : "password"} className="pr-12" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-[calc(50%+7px)] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl bg-violet-500/10"
        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
      >
        <Image
          src={show ? "/assets/ui/icon-eye-off.svg" : "/assets/ui/icon-eye.svg"}
          alt=""
          width={20}
          height={20}
          className="opacity-80"
        />
      </button>
    </div>
  );
}