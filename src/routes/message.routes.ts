import { Router } from 'express';
import type { MessageController } from '../controllers/MessageController';

export function buildMessageRouter(controller: MessageController): Router {
  const router = Router();
  router.post('/text', controller.sendText);
  router.post('/template', controller.sendTemplate);
  return router;
}
