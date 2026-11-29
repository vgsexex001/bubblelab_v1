import { Suspense } from "react";
import { AuthBackdrop } from "@/components/auth/AuthBackdrop";
import { SignupForm } from "@/components/auth/SignupForm";

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <AuthBackdrop>
          <p className="text-violet-200/70">Carregando…</p>
        </AuthBackdrop>
      }
    >
      <SignupForm />
    </Suspense>
  );
}