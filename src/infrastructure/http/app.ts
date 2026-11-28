import express, { Express, Request, Response } from 'express';
import { SubscriptionBillingService } from '../../domain/services/SubscriptionBillingService';
import { createRenewalRouter } from './routes/renewalRoutes';

/**
 * Configures the Express application with JSON parsing, health check, and API routes.
 */
export function createApp(billingService: SubscriptionBillingService): Express {
  const app = express();

  app.use(express.json());

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api', createRenewalRouter(billingService));

  return app;
}
