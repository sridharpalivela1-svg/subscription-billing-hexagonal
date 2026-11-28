/**
 * Domain entity representing a user's recurring subscription.
 */
export interface Subscription {
  id: string;
  userId: string;
  basePrice: number;
  expiresAt: Date;
}
