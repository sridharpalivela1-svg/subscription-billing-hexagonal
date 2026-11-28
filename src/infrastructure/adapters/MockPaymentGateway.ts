import { IPaymentGateway } from '../../domain/ports/IPaymentGateway';

export interface MockPaymentGatewayConfig {
  apiKey?: string;
  endpointUrl?: string;
}

/**
 * Fake payment gateway adapter simulating a third-party HTTP billing provider.
 */
export class MockPaymentGateway implements IPaymentGateway {
  private readonly apiKey: string;
  private readonly endpointUrl: string;

  constructor(config: MockPaymentGatewayConfig = {}) {
    this.apiKey = config.apiKey ?? process.env.PAYMENT_GATEWAY_API_KEY ?? 'mock_default_key';
    this.endpointUrl =
      config.endpointUrl ??
      process.env.PAYMENT_GATEWAY_URL ??
      'https://api.mock-payments.local/v1/charges';
  }

  public async charge(stripeCustomerId: string, amount: number): Promise<boolean> {
    if (!stripeCustomerId || amount < 0 || !this.apiKey || !this.endpointUrl) {
      return false;
    }

    // Simulated non-blocking HTTP charge request
    return Promise.resolve(true);
  }
}
