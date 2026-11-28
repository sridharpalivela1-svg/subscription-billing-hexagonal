import {
  IPaymentGateway,
  ISubscriptionRepository,
  ITimeProvider,
  UserSubscriptionRecord
} from '../../src/domain/ports';
import { SubscriptionBillingService } from '../../src/domain/services/SubscriptionBillingService';

describe('SubscriptionBillingService', () => {
  let mockRepository: jest.Mocked<ISubscriptionRepository>;
  let mockPaymentGateway: jest.Mocked<IPaymentGateway>;
  let mockTimeProvider: jest.Mocked<ITimeProvider>;
  let service: SubscriptionBillingService;

  const createRecord = (overrides?: Partial<UserSubscriptionRecord>): UserSubscriptionRecord => ({
    user: {
      id: 'user-1',
      stripeCustomerId: 'cus_123',
      ...(overrides?.user ?? {})
    },
    subscription: {
      id: 'sub-1',
      userId: 'user-1',
      basePrice: 100,
      expiresAt: new Date('2025-06-01T00:00:00.000Z'),
      ...(overrides?.subscription ?? {})
    }
  });

  beforeEach(() => {
    mockRepository = {
      findUserWithSubscription: jest.fn(),
      updateExpirationDate: jest.fn().mockResolvedValue(undefined)
    };

    mockPaymentGateway = {
      charge: jest.fn().mockResolvedValue(true)
    };

    mockTimeProvider = {
      now: jest.fn().mockReturnValue(new Date('2026-07-15T12:00:00.000Z')),
      addYears: jest.fn((date: Date, years: number) => {
        const next = new Date(date.getTime());
        next.setUTCFullYear(next.getUTCFullYear() + years);
        return next;
      })
    };

    service = new SubscriptionBillingService(
      mockRepository,
      mockPaymentGateway,
      mockTimeProvider
    );
  });

  it('should apply a 10% discount in December and add exactly 1 year to expiration', async () => {
    const record = createRecord({
      subscription: {
        id: 'sub-dec',
        userId: 'user-1',
        basePrice: 100,
        expiresAt: new Date('2025-03-10T00:00:00.000Z')
      }
    });
    mockRepository.findUserWithSubscription.mockResolvedValue(record);
    mockTimeProvider.now.mockReturnValue(new Date('2026-12-15T12:00:00.000Z'));

    const result = await service.renewSubscription('user-1');

    expect(result).toEqual({
      success: true,
      message: 'Renewal successful',
      chargedAmount: 90,
      newExpiresAt: new Date('2026-03-10T00:00:00.000Z')
    });
    expect(mockPaymentGateway.charge).toHaveBeenCalledWith('cus_123', 90);
    expect(mockRepository.updateExpirationDate).toHaveBeenCalledWith(
      'sub-dec',
      new Date('2026-03-10T00:00:00.000Z')
    );
  });

  it('should charge standard price in non-December months', async () => {
    const record = createRecord({
      subscription: {
        id: 'sub-nov',
        userId: 'user-1',
        basePrice: 120,
        expiresAt: new Date('2025-05-01T00:00:00.000Z')
      }
    });
    mockRepository.findUserWithSubscription.mockResolvedValue(record);
    mockTimeProvider.now.mockReturnValue(new Date('2026-11-20T12:00:00.000Z'));

    const result = await service.renewSubscription('user-1');

    expect(result).toEqual({
      success: true,
      message: 'Renewal successful',
      chargedAmount: 120,
      newExpiresAt: new Date('2026-05-01T00:00:00.000Z')
    });
    expect(mockPaymentGateway.charge).toHaveBeenCalledWith('cus_123', 120);
    expect(mockRepository.updateExpirationDate).toHaveBeenCalledWith(
      'sub-nov',
      new Date('2026-05-01T00:00:00.000Z')
    );
  });

  it('should fail gracefully if the payment gateway returns false', async () => {
    const record = createRecord();
    mockRepository.findUserWithSubscription.mockResolvedValue(record);
    mockPaymentGateway.charge.mockResolvedValue(false);

    const result = await service.renewSubscription('user-1');

    expect(result).toEqual({
      success: false,
      message: 'Payment failed'
    });
    expect(mockRepository.updateExpirationDate).not.toHaveBeenCalled();
  });

  it('should fail gracefully if the payment gateway throws an error', async () => {
    const record = createRecord();
    mockRepository.findUserWithSubscription.mockResolvedValue(record);
    mockPaymentGateway.charge.mockRejectedValue(new Error('Gateway timeout'));

    const result = await service.renewSubscription('user-1');

    expect(result).toEqual({
      success: false,
      message: 'Payment failed due to gateway error'
    });
    expect(mockRepository.updateExpirationDate).not.toHaveBeenCalled();
  });

  it('should fail if the subscription is not yet expired', async () => {
    const record = createRecord({
      subscription: {
        id: 'sub-active',
        userId: 'user-1',
        basePrice: 100,
        expiresAt: new Date('2027-01-01T00:00:00.000Z')
      }
    });
    mockRepository.findUserWithSubscription.mockResolvedValue(record);
    mockTimeProvider.now.mockReturnValue(new Date('2026-07-15T12:00:00.000Z'));

    const result = await service.renewSubscription('user-1');

    expect(result).toEqual({
      success: false,
      message: 'Subscription is not yet expired'
    });
    expect(mockPaymentGateway.charge).not.toHaveBeenCalled();
    expect(mockRepository.updateExpirationDate).not.toHaveBeenCalled();
  });

  it('should fail if user or subscription is not found', async () => {
    mockRepository.findUserWithSubscription.mockResolvedValue(null);

    const result = await service.renewSubscription('missing-user');

    expect(result).toEqual({
      success: false,
      message: 'User or subscription not found'
    });
    expect(mockPaymentGateway.charge).not.toHaveBeenCalled();
    expect(mockRepository.updateExpirationDate).not.toHaveBeenCalled();
  });
});
