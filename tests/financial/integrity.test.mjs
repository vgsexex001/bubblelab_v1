import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";

test("deposit UI não credita saldo otimista antes da confirmação", () => {
  const src = readFileSync("components/ui/DepositModal.tsx", "utf8");
  assert.doesNotMatch(src, /setBalance\s*\(/, "DepositModal não deve alterar saldo local no submit");
});

test("utilitário gera idempotency keys distintas", async () => {
  const { generateIdempotencyKey } = await import("../../lib/utils/paymentUtils.ts");
  const a = generateIdempotencyKey();
  const b = generateIdempotencyKey();
  assert.notEqual(a, b);
});

test("webhook verifica assinatura HMAC", async () => {
  const { verifyWebhookSignature } = await import("../../lib/utils/paymentUtils.ts");
  const body = '{"event":"test"}';
  const secret = "unit-test-secret";
  const crypto = await import("crypto");
  const sig = crypto.createHmac("sha256", secret).update(body, "utf8").digest("hex");
  assert.equal(verifyWebhookSignature(body, `sha256=${sig}`, secret), true);
  assert.equal(verifyWebhookSignature(body, "sha256=deadbeef", secret), false);
});