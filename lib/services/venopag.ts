import axios, { AxiosError, type AxiosInstance } from "axios";
import { generateIdempotencyKey, type PaymentMethod, type VenoPagCustomer } from "@/lib/utils/paymentUtils";

export type VenoPagPaymentStatus =
  | "pending"
  | "approved"
  | "failed"
  | "refunded"
  | "processing";

export interface CreatePaymentParams {
  amountCents: number;
  currency?: string;
  method: PaymentMethod;
  customer: VenoPagCustomer;
  metadata: Record<string, string>;
  webhookUrl: string;
  idempotencyKey?: string;
}

export interface VenoPagPaymentResponse {
  id: string;
  status: VenoPagPaymentStatus;
  amount: number;
  currency: string;
  method: PaymentMethod;
  pix?: {
    qr_code: string;
    copy_paste: string;
    expires_at?: string;
  };
  credit_card?: {
    requires_3ds: boolean;
    redirect_url?: string;
  };
  wallet?: {
    redirect_url?: string;
  };
}

export interface VenoPagWebhookEvent {
  id: string;
  type:
    | "payment.approved"
    | "payment.failed"
    | "payment.refunded"
    | "chargeback.initiated"
    | "payout.approved"
    | "payout.failed";
  data: {
    payment_id: string;
    amount: number;
    currency: string;
    metadata?: Record<string, string>;
    failure_reason?: string;
  };
}

export interface CreatePayoutParams {
  amountCents: number;
  currency?: string;
  pixKey: string;
  metadata: Record<string, string>;
  webhookUrl: string;
  idempotencyKey?: string;
}

export interface VenoPagPayoutResponse {
  id: string;
  status: VenoPagPaymentStatus;
  amount: number;
  currency: string;
}

export class PaymentService {
  private client: AxiosInstance;
  private apiKey: string;

  constructor() {
    const baseURL =
      process.env.VENOPAG_BASE_URL ?? "https://api.venopagments.com/v1";
    this.apiKey = process.env.VENOPAG_API_KEY ?? "";

    this.client = axios.create({
      baseURL,
      timeout: 30_000,
      headers: {
        "Content-Type": "application/json",
      },
    });
  }

  private headers(idempotencyKey: string) {
    return {
      "X-API-Key": this.apiKey,
      "Idempotency-Key": idempotencyKey,
    };
  }

  async createPayment(params: CreatePaymentParams): Promise<VenoPagPaymentResponse> {
    const idempotencyKey = params.idempotencyKey ?? generateIdempotencyKey();

    if (!this.apiKey) {
      if (process.env.NODE_ENV === "development") {
        return this.mockCreatePayment(params, idempotencyKey);
      }
      throw new Error("VENOPAG_API_KEY is not configured");
    }

    try {
      const { data } = await this.client.post<VenoPagPaymentResponse>(
        "/payments",
        {
          amount: params.amountCents,
          currency: params.currency ?? "BRL",
          method: params.method,
          customer: params.customer,
          metadata: params.metadata,
          webhook_url: params.webhookUrl,
        },
        { headers: this.headers(idempotencyKey) }
      );
      return data;
    } catch (err) {
      throw this.wrapError(err, "createPayment");
    }
  }

  async getPaymentStatus(paymentId: string): Promise<VenoPagPaymentResponse> {
    if (!this.apiKey) {
      if (process.env.NODE_ENV === "development") {
        return {
          id: paymentId,
          status: "approved",
          amount: 0,
          currency: "BRL",
          method: "pix",
        };
      }
      throw new Error("VENOPAG_API_KEY is not configured");
    }

    try {
      const { data } = await this.client.get<VenoPagPaymentResponse>(
        `/payments/${paymentId}`,
        { headers: { "X-API-Key": this.apiKey } }
      );
      return data;
    } catch (err) {
      throw this.wrapError(err, "getPaymentStatus");
    }
  }

  async createPayout(params: CreatePayoutParams): Promise<VenoPagPayoutResponse> {
    const idempotencyKey = params.idempotencyKey ?? generateIdempotencyKey();

    if (!this.apiKey) {
      if (process.env.NODE_ENV === "development") {
        return {
          id: `payout_mock_${idempotencyKey.slice(0, 8)}`,
          status:
            params.metadata.first_withdrawal === "true" ? "processing" : "approved",
          amount: params.amountCents,
          currency: params.currency ?? "BRL",
        };
      }
      throw new Error("VENOPAG_API_KEY is not configured");
    }

    try {
      const { data } = await this.client.post<VenoPagPayoutResponse>(
        "/payouts",
        {
          amount: params.amountCents,
          currency: params.currency ?? "BRL",
          method: "pix",
          destination: {
            pix_key: params.pixKey,
            type: "random",
          },
          metadata: params.metadata,
          webhook_url: params.webhookUrl,
        },
        { headers: this.headers(idempotencyKey) }
      );
      return data;
    } catch (err) {
      throw this.wrapError(err, "createPayout");
    }
  }

  async createRefund(paymentId: string, amountCents: number, reason: string) {
    const idempotencyKey = generateIdempotencyKey();

    if (!this.apiKey) {
      if (process.env.NODE_ENV === "development") {
        return { id: `refund_mock_${paymentId}`, status: "processing" };
      }
      throw new Error("VENOPAG_API_KEY is not configured");
    }

    try {
      const { data } = await this.client.post(
        "/refunds",
        {
          payment_id: paymentId,
          amount: amountCents,
          reason,
        },
        { headers: this.headers(idempotencyKey) }
      );
      return data;
    } catch (err) {
      throw this.wrapError(err, "createRefund");
    }
  }

  private mockCreatePayment(
    params: CreatePaymentParams,
    idempotencyKey: string
  ): VenoPagPaymentResponse {
    const id = `mock_${idempotencyKey.slice(0, 8)}`;
    const base: VenoPagPaymentResponse = {
      id,
      status: "pending",
      amount: params.amountCents,
      currency: params.currency ?? "BRL",
      method: params.method,
    };

    if (params.method === "pix") {
      return {
        ...base,
        pix: {
          qr_code: `00020126580014br.gov.bcb.pix0136${id}520400005303986540${(params.amountCents / 100).toFixed(2)}5802BR5925BubbleLab Mock6009SAO PAULO62070503***6304ABCD`,
          copy_paste: `bubblelab-pix-mock-${id}`,
          expires_at: new Date(Date.now() + 30 * 60_000).toISOString(),
        },
      };
    }

    if (params.method === "credit_card") {
      return {
        ...base,
        credit_card: { requires_3ds: true, redirect_url: `/deposit/3ds?payment=${id}` },
      };
    }

    return {
      ...base,
      wallet: { redirect_url: `/deposit/wallet?payment=${id}` },
    };
  }

  private wrapError(err: unknown, op: string): Error {
    if (err instanceof AxiosError) {
      const status = err.response?.status;
      const body = err.response?.data;
      return new Error(
        `VenoPag ${op} failed${status ? ` (${status})` : ""}: ${JSON.stringify(body ?? err.message)}`
      );
    }
    return err instanceof Error ? err : new Error(String(err));
  }
}

let singleton: PaymentService | null = null;

export function getPaymentService(): PaymentService {
  if (!singleton) {
    singleton = new PaymentService();
  }
  return singleton;
}