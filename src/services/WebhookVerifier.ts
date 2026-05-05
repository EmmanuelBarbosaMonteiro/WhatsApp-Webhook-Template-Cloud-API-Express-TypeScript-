/**
 * Responsavel pela verificacao inicial do webhook (handshake).
 *
 * Quando voce cadastra a URL no App Dashboard, a Meta envia um GET com:
 *   ?hub.mode=subscribe
 *   &hub.verify_token=<o token que voce configurou no painel>
 *   &hub.challenge=<numero aleatorio>
 *
 * Voce DEVE:
 *   1. Conferir que `hub.mode === "subscribe"`.
 *   2. Conferir que `hub.verify_token` bate com o WEBHOOK_VERIFY_TOKEN do .env.
 *   3. Responder 200 com o `hub.challenge` em texto puro.
 *   Caso contrario, responder 403.
 *
 * Doc: https://developers.facebook.com/docs/graph-api/webhooks/getting-started#verification-requests
 */
export class WebhookVerifier {
  constructor(private readonly expectedToken: string) {}

  verify(mode: string | undefined, token: string | undefined, challenge: string | undefined): string | null {
    if (mode === 'subscribe' && token === this.expectedToken && challenge) {
      return challenge;
    }
    return null;
  }
}
