import express, { type Express } from 'express';

import type { AppConfig } from './config/env';
import { rawBodyJson } from './middlewares/rawBody';
import { errorHandler } from './middlewares/errorHandler';

import { SignatureValidator } from './services/SignatureValidator';
import { WebhookVerifier } from './services/WebhookVerifier';
import { WebhookEventProcessor } from './services/WebhookEventProcessor';
import { WhatsAppApiClient } from './services/WhatsAppApiClient';
import { MessageSender } from './services/MessageSender';

import { WebhookController } from './controllers/WebhookController';
import { MessageController } from './controllers/MessageController';

import { buildWebhookRouter } from './routes/webhook.routes';
import { buildMessageRouter } from './routes/message.routes';

/**
 * Composition Root.
 *
 * Centralizamos aqui a INSTANCIACAO de todas as dependencias e a injecao
 * nos controllers. Em producao, troque por um container DI se preferir
 * (tsyringe, awilix, inversify) - o template fica simples de proposito.
 */
export function createApp(config: AppConfig): Express {
  const app = express();

  // --- Infra ---------------------------------------------------------------
  // Body JSON COM captura do raw para validacao HMAC do webhook.
  app.use(rawBodyJson);

  // --- Services (singletons da aplicacao) ----------------------------------
  const signatureValidator = new SignatureValidator(config.webhook.appSecret);
  const webhookVerifier = new WebhookVerifier(config.webhook.verifyToken);
  const eventProcessor = new WebhookEventProcessor();
  const apiClient = new WhatsAppApiClient(config);
  const messageSender = new MessageSender(apiClient);

  // --- Controllers ---------------------------------------------------------
  const webhookController = new WebhookController(webhookVerifier, signatureValidator, eventProcessor);
  const messageController = new MessageController(messageSender);

  // --- Rotas ---------------------------------------------------------------
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/webhook', buildWebhookRouter(webhookController));
  app.use('/messages', buildMessageRouter(messageController));

  // --- Error handler (sempre por ultimo) -----------------------------------
  app.use(errorHandler);

  return app;
}
