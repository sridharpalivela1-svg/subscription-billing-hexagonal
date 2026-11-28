/**
 * Output port abstracting third-party payment processing.
 */
export interface IPaymentGateway {
  charge(stripeCustomerId: string, amount: number): Promise<boolean>;
}
