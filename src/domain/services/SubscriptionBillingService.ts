import { IPaymentGateway } from '../ports/IPaymentGateway';
import { ISubscriptionRepository } from '../ports/ISubscriptionRepository';
import { ITimeProvider } from '../ports/ITimeProvider';

const DECEMBER_UTC_MONTH = 11;
const DECEMBER_DISCOUNT_MULTIPLIER = 0.9;
const RENEWAL_PERIOD_YEARS = 1;

/**
 * Outcome returned by a subscription renewal attempt.
 */
export interface RenewalResult {
  success: boolean;
  message: string;
  chargedAmount?: number;
  newExpiresAt?: Date;
}

/**
 * Core domain service enforcing subscription renewal rules without direct I/O or system clock calls.
 */
export class SubscriptionBillingService {
  constructor(
    private readonly subscriptionRepository: ISubscriptionRepository,
    private readonly paymentGateway: IPaymentGateway,
    private readonly timeProvider: ITimeProvider
  ) {}

  /**
   * Attempts to renew an expired subscription for the specified user.
   */
  public async renewSubscription(userId: string): Promise<RenewalResult> {
    const record = await this.subscriptionRepository.findUserWithSubscription(userId);
    if (!record) {
      return {
        success: false,
        message: 'User or subscription not found'
      };
    }

    const { user, subscription } = record;
    const currentTime = this.timeProvider.now();

    if (subscription.expiresAt.getTime() > currentTime.getTime()) {
      return {
        success: false,
        message: 'Subscription is not yet expired'
      };
    }

    const amountToCharge = this.calculateRenewalAmount(subscription.basePrice, currentTime);

    let paymentSucceeded = false;
    try {
      paymentSucceeded = await this.paymentGateway.charge(user.stripeCustomerId, amountToCharge);
    } catch {
      return {
        success: false,
        message: 'Payment failed due to gateway error'
      };
    }

    if (!paymentSucceeded) {
      return {
        success: false,
        message: 'Payment failed'
      };
    }

    const newExpiresAt = this.timeProvider.addYears(subscription.expiresAt, RENEWAL_PERIOD_YEARS);
    await this.subscriptionRepository.updateExpirationDate(subscription.id, newExpiresAt);

    return {
      success: true,
      message: 'Renewal successful',
      chargedAmount: amountToCharge,
      newExpiresAt
    };
  }

  private calculateRenewalAmount(basePrice: number, currentTime: Date): number {
    const isDecember = currentTime.getUTCMonth() === DECEMBER_UTC_MONTH;
    if (!isDecember) {
      return basePrice;
    }
    return Number((basePrice * DECEMBER_DISCOUNT_MULTIPLIER).toFixed(2));
  }
}
