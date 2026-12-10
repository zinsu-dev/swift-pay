/** Amount to fund, in integer kobo. */
export interface FundInitRequest {
  amount: number;
}

export interface FundInitResponse {
  /** Allowlisted https Paystack checkout URL. Validate before redirecting. */
  authorizationUrl: string;
  /** Backend transaction reference used to track this funding. */
  reference: string;
}
