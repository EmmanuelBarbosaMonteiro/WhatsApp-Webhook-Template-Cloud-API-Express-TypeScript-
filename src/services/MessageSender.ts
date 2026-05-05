import type { WhatsAppApiClient } from './WhatsAppApiClient';
import type {
  SendTextMessageInput,
  SendTemplateMessageInput,
  WhatsAppSendResponse,
} from '../types/whatsapp.types';

/**
 * Servico de envio de mensagens.
 *
 * Cobre os dois cenarios mais usados:
 *   - Texto simples (so dentro da janela de 24h apos o ultimo contato do cliente).
 *   - Template aprovado (unica forma de iniciar conversa fora da janela de 24h).
 *
 * Doc:
 *   - Reference geral: https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages
 *   - Janela de 24h:   https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-message-templates
 *   - Tipos de msg:    https://developers.facebook.com/docs/whatsapp/cloud-api/messages
 */
export class MessageSender {
  constructor(private readonly api: WhatsAppApiClient) {}

  async sendText(input: SendTextMessageInput): Promise<WhatsAppSendResponse> {
    return this.api.post<WhatsAppSendResponse>('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: input.to,
      type: 'text',
      text: {
        body: input.body,
        preview_url: input.previewUrl ?? false,
      },
    });
  }

  async sendTemplate(input: SendTemplateMessageInput): Promise<WhatsAppSendResponse> {
    return this.api.post<WhatsAppSendResponse>('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: input.to,
      type: 'template',
      template: {
        name: input.templateName,
        language: { code: input.languageCode },
        components: input.components ?? [],
      },
    });
  }
}
