import { Router } from 'express';
import type { WebhookController } from '../controllers/WebhookController';

/**
 * Rotas do webhook. Mantemos a definicao de rotas separada do controller
 * para respeitar o SRP: este arquivo so mapeia path -> handler.
 */
export function buildWebhookRouter(controller: WebhookController): Router {
  const router = Router();

  // GET de verificacao (handshake unico ao cadastrar a URL no App Dashboard).
  router.get('/', controller.verify);

  // POST de eventos. O middleware de raw body ja foi aplicado no app.ts.
  router.post('/', controller.receive);

  return router;
}
