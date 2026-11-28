import { Request, Response, Router } from 'express';
import { SubscriptionBillingService } from '../../../domain/services/SubscriptionBillingService';

/**
 * Creates Express routes exposing subscription renewal operations.
 */
export function createRenewalRouter(billingService: SubscriptionBillingService): Router {
  const router = Router();

  router.post('/renew', async (req: Request, res: Response): Promise<void> => {
    const userId = req.body?.userId;
    if (typeof userId !== 'string' || userId.trim().length === 0) {
      res.status(400).json({
        success: false,
        message: 'userId is required'
      });
      return;
    }

    try {
      const result = await billingService.renewSubscription(userId.trim());
      if (!result.success) {
        res.status(400).json({
          success: false,
          message: result.message
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      console.error('Unexpected error renewing subscription:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  });

  return router;
}
