import { Pool } from 'pg';
import {
  ISubscriptionRepository,
  UserSubscriptionRecord
} from '../../domain/ports/ISubscriptionRepository';

interface SubscriptionQueryRow {
  user_id: string;
  stripe_customer_id: string;
  subscription_id: string;
  base_price: string | number;
  expires_at: Date | string;
}

/**
 * PostgreSQL adapter implementing subscription persistence operations.
 */
export class SubscriptionRepository implements ISubscriptionRepository {
  constructor(private readonly pool: Pool) {}

  public async findUserWithSubscription(userId: string): Promise<UserSubscriptionRecord | null> {
    const query = `
      SELECT
        u.id AS user_id,
        u.stripe_customer_id,
        s.id AS subscription_id,
        s.base_price,
        s.expires_at
      FROM users u
      INNER JOIN subscriptions s ON s.user_id = u.id
      WHERE u.id = $1
      ORDER BY s.expires_at DESC
      LIMIT 1
    `;

    const result = await this.pool.query<SubscriptionQueryRow>(query, [userId]);
    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      user: {
        id: row.user_id,
        stripeCustomerId: row.stripe_customer_id
      },
      subscription: {
        id: row.subscription_id,
        userId: row.user_id,
        basePrice: Number(row.base_price),
        expiresAt: new Date(row.expires_at)
      }
    };
  }

  public async updateExpirationDate(subscriptionId: string, newExpiresAt: Date): Promise<void> {
    const query = `
      UPDATE subscriptions
      SET expires_at = $1
      WHERE id = $2
    `;

    await this.pool.query(query, [newExpiresAt, subscriptionId]);
  }
}
