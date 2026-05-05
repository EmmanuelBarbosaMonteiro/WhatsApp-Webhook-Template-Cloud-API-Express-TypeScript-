import { logger } from '../utils/logger';
import type {
  WhatsAppWebhookPayload,
  WhatsAppIncomingMessage,
  WhatsAppStatusUpdate,
} from '../types/whatsapp.types';

/**
 * Processa um payload recebido do webhook.
 *
 * REGRA DE OURO (Meta):
 *   - Responder HTTP 200 em ate ~5 segundos.
 *   - Se demorar, a Meta REENVIA o evento (com backoff de ate 36h).
 *   - Por isso, o controller responde 200 ANTES de processar; este service
 *     deve fazer o trabalho de forma assincrona e idempotente.
 *
 * IDEMPOTENCIA:
 *   Use `message.id` (ou `status.id`) como chave para deduplicar antes de
 *   gravar no banco / disparar acoes externas. Reentregas vao chegar.
 *
 * Doc: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks
 */
export class WebhookEventProcessor {
  async process(payload: WhatsAppWebhookPayload): Promise<void> {
    if (payload.object !== 'whatsapp_business_account') {
      logger.warn('Payload com object inesperado', { object: payload.object });
      return;
    }

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field !== 'messages') {
          // Outros campos podem ser assinados (account_alerts, etc). Ignoramos por padrao.
          continue;
        }

        const value = change.value;

        // 1) Mensagens recebidas (texto, midia, interactive, etc.)
        for (const msg of value.messages ?? []) {
          await this.handleIncomingMessage(msg);
        }

        // 2) Atualizacoes de status (sent / delivered / read / failed)
        for (const status of value.statuses ?? []) {
          await this.handleStatusUpdate(status);
        }

        // 3) Erros embutidos no payload (ex: template rejeitado)
        for (const err of value.errors ?? []) {
          logger.error('Erro embutido no webhook', err);
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // PONTO DE EXTENSAO #1
  // Substitua o corpo deste metodo pela sua regra de negocio:
  //   - persistir em banco (use msg.id como chave de idempotencia)
  //   - enfileirar para um worker (BullMQ, SQS, RabbitMQ...)
  //   - rotear para um chatbot / atendente humano
  // -------------------------------------------------------------------------
  private async handleIncomingMessage(msg: WhatsAppIncomingMessage): Promise<void> {
    logger.info('Mensagem recebida', {
      id: msg.id,
      from: msg.from,
      type: msg.type,
      text: msg.text?.body,
    });
  }

  // -------------------------------------------------------------------------
  // PONTO DE EXTENSAO #2
  // Atualize o status da mensagem na sua base (sent -> delivered -> read).
  // Em caso de `failed`, leia `status.errors` para tracar a causa.
  // -------------------------------------------------------------------------
  private async handleStatusUpdate(status: WhatsAppStatusUpdate): Promise<void> {
    logger.info('Status update', {
      id: status.id,
      status: status.status,
      to: status.recipient_id,
    });
  }
}
