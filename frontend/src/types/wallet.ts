/** Wallet account. Balance is integer kobo — never floats. */
export interface Wallet {
  id: string;
  currency: 'NGN';
  /** Integer kobo. Display only via formatNaira. */
  balance: number;
}
