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
      <span className="mt-3 block text-left text-xs font-semibold tracking-wide text-violet-50">{label}</span>
      <input
        type={type}
        placeholder={label}
        className={`mt-1.5 w-full rounded-xl border border-violet-200/45 bg-[#221838] px-4 py-3.5 text-base text-white shadow-[inset_0_2px_8px_rgba(0,0,0,0.35)] placeholder:text-[#efe8ff] focus:border-amber-200/80 focus:outline-none focus:ring-2 focus:ring-amber-200/40 ${className}`}
        {...props}
      />
      {hint && <span className="mt-1 block text-xs text-violet-100">{hint}</span>}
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