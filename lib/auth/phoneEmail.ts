export function normalizePhoneDigits(input: string): string {
  return input.replace(/\D/g, "");
}

export function looksLikePhone(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.includes("@")) return false;
  const digits = normalizePhoneDigits(trimmed);
  return digits.length >= 10 && digits.length <= 13;
}

/** Converte telefone BR em e-mail sintético compatível com Supabase Auth. */
export function phoneToAuthEmail(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  return `p${digits}@bubblecash.app`;
}

export function resolveAuthEmail(identifier: string): string {
  if (identifier.includes("@")) return identifier.trim().toLowerCase();
  if (looksLikePhone(identifier)) return phoneToAuthEmail(identifier);
  return identifier.trim().toLowerCase();
}