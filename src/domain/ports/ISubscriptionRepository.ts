import { Subscription } from '../entities/Subscription';
import { User } from '../entities/User';

/**
 * Combined domain aggregate returned when looking up a user's subscription.
 */
export interface UserSubscriptionRecord {
  user: User;
  subscription: Subscription;
}

/**
 * Output port for persisting and retrieving users and their subscriptions.
 */
export interface ISubscriptionRepository {
  findUserWithSubscription(userId: string): Promise<UserSubscriptionRecord | null>;
  updateExpirationDate(subscriptionId: string, newExpiresAt: Date): Promise<void>;
}
