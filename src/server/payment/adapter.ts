/** Provider-neutral payment adapter. Every result here is independent provider evidence. */
export type ValidatedEvidence = {
  tranId: string;
  status: "captured" | "failed" | "cancelled";
  validationId: string | null;
  bankTranId: string | null;
  amountMinor: bigint | null;
  currency: string | null;
  riskLevel: number;
};

export class AmbiguousProviderError extends Error {}

export interface PaymentAdapter {
  readonly provider: "fake" | "sslcommerz";
  /** Hosted checkout session; throws AmbiguousProviderError when the outcome is unknown. */
  createSession(input: { tranId: string; amountMinor: bigint; origin: string }): Promise<{ url: string; expiresAt: Date }>;
  /** Validate a provider validation id over the provider's own channel; null = unavailable now. */
  validate(validationId: string): Promise<ValidatedEvidence | null>;
  /** Query by merchant transaction id (polling); null = nothing conclusive yet. */
  query(tranId: string): Promise<ValidatedEvidence | null>;
}
