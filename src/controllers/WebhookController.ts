import type { Request, Response } from 'express';
import type { WebhookVerifier } from '../services/WebhookVerifier';
import type { SignatureValidator } from '../services/SignatureValidator';
import type { WebhookEventProcessor } from '../services/WebhookEventProcessor';
import type { WhatsAppWebhookPayload } from '../types/whatsapp.types';
import { logger } from '../utils/logger';

/**
 * Controller do webhook.
 *
 * Recebe duas operacoes:
 *   GET  /webhook  -> handshake de verificacao da Meta
 *   POST /webhook  -> eventos (mensagens recebidas, status, etc.)
 *
 * Dependencias injetadas via construtor (DIP) -> facilita testar e trocar.
 */
export class WebhookController {
  constructor(
    private readonly verifier: WebhookVerifier,
    private readonly signature: SignatureValidator,
    private readonly processor: WebhookEventProcessor,
  ) {}

  // ---------------------------------------------------------------------------
  // GET /webhook
  // A Meta envia este request UMA VEZ ao salvar a URL no painel.
  // Retornamos o `hub.challenge` em texto puro com 200 quando o token confere.
  // Doc: https://developers.facebook.com/docs/graph-api/webhooks/getting-started#verification-requests
  // ---------------------------------------------------------------------------
  verify = (req: Request, res: Response): void => {
    const mode = req.query['hub.mode'] as string | undefined;
    const token = req.query['hub.verify_token'] as string | undefined;
    const challenge = req.query['hub.challenge'] as string | undefined;

    const result = this.verifier.verify(mode, token, challenge);
    if (result) {
      logger.info('Webhook verificado com sucesso pela Meta');
      res.status(200).type('text/plain').send(result);
      return;
    }

    logger.warn('Falha na verificacao do webhook', { mode, hasToken: Boolean(token) });
    res.sendStatus(403);
  };

  // ---------------------------------------------------------------------------
  // POST /webhook
  // 1. Valida X-Hub-Signature-256 sobre o RAW body.
  // 2. Responde 200 IMEDIATAMENTE (regra dos 5s da Meta).
  // 3. Processa o evento de forma assincrona (fire-and-forget aqui;
  //    em producao, jogue numa fila para nao perder nada).
  // ---------------------------------------------------------------------------
  receive = (req: Request, res: Response): void => {
    const signatureHeader = req.header('x-hub-signature-256');
    if (!this.signature.isValid(req.rawBody, signatureHeader)) {
      logger.warn('Assinatura HMAC invalida no webhook');
      res.sendStatus(401);
      return;
    }

    // Responder 200 ANTES de processar e crucial para nao acumular reentregas.
    res.sendStatus(200);

    const payload = req.body as WhatsAppWebhookPayload;
    this.processor.process(payload).catch((err) => {
      // Erros aqui NAO devem voltar para a Meta (ja respondemos 200).
      // Logue, monitore e re-tente internamente.
      logger.error('Falha ao processar evento do webhook', err);
    });
  };
}
