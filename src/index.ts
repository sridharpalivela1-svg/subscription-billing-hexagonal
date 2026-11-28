import dotenv from 'dotenv';
import { SubscriptionBillingService } from './domain/services/SubscriptionBillingService';
import {
  MockPaymentGateway,
  SubscriptionRepository,
  SystemTimeProvider
} from './infrastructure/adapters';
import { createDatabasePool } from './infrastructure/config/database';
import { createApp } from './infrastructure/http/app';

dotenv.config();

const PORT = Number(process.env.PORT ?? 3000);

function bootstrap(): void {
  const pool = createDatabasePool();
  const subscriptionRepository = new SubscriptionRepository(pool);
  const paymentGateway = new MockPaymentGateway({
    apiKey: process.env.PAYMENT_GATEWAY_API_KEY,
    endpointUrl: process.env.PAYMENT_GATEWAY_URL
  });
  const timeProvider = new SystemTimeProvider();

  const billingService = new SubscriptionBillingService(
    subscriptionRepository,
    paymentGateway,
    timeProvider
  );

  const app = createApp(billingService);

  const server = app.listen(PORT, () => {
    console.log(`Subscription billing API listening on port ${PORT}`);
  });

  const shutdown = async (): Promise<void> => {
    server.close();
    await pool.end();
    process.exit(0);
  };

  process.on('SIGTERM', () => {
    void shutdown();
  });
  process.on('SIGINT', () => {
    void shutdown();
  });
}

bootstrap();
