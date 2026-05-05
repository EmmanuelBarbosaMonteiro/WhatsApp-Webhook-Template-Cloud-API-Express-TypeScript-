import axios, { AxiosInstance } from 'axios';
import type { AppConfig } from '../config/env';

/**
 * Cliente HTTP "burro" da Graph API.
 *
 * Por que separar do MessageSender?
 * - SRP: este arquivo so cuida de transporte (URL, headers, timeout, erros HTTP).
 * - DIP: o MessageSender depende da abstracao desta classe, nao do axios.
 *   Em testes voce injeta um mock que implementa `post`.
 *
 * Endpoint base: https://graph.facebook.com/{version}/{phone-number-id}
 * Doc:           https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages
 */
export class WhatsAppApiClient {
  private readonly http: AxiosInstance;

  constructor(config: AppConfig) {
    const baseURL = `https://graph.facebook.com/${config.whatsapp.graphApiVersion}/${config.whatsapp.phoneNumberId}`;

    this.http = axios.create({
      baseURL,
      timeout: 10_000,
      headers: {
        Authorization: `Bearer ${config.whatsapp.accessToken}`,
        'Content-Type': 'application/json',
      },
    });
  }

  async post<TResponse, TBody = unknown>(path: string, body: TBody): Promise<TResponse> {
    const { data } = await this.http.post<TResponse>(path, body);
    return data;
  }
}
