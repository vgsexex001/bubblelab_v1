import { createHmac, randomUUID, timingSafeEqual } from "crypto";

export function generateIdempotencyKey(): string {
  return randomUUID();
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader || !secret) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

  const provided = signatureHeader.replace(/^sha256=/i, "").trim();

  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(provided, "hex");
    if (a.length !== b.length) {
      return false;
    }
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function centsToBRLDisplay(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export const DEPOSIT_PACKS = [
  { id: "starter", label: "Starter Pack", amountCents: 1000, badge: "Mais popular" },
  { id: "pro", label: "Pro Pack", amountCents: 5000, badge: null },
  {
    id: "whale",
    label: "Whale Pack",
    amountCents: 50000,
    badge: "Melhor valor (economize 40%)",
  },
] as const;

export const MIN_WITHDRAWAL_CENTS = 2000;

export type PaymentMethod = "pix" | "credit_card" | "wallet";

export interface VenoPagCustomer {
  name: string;
  email: string;
  cpf: string;
}