import crypto from 'node:crypto';

/**
 * Valida a assinatura HMAC SHA-256 enviada pela Meta no header
 * `X-Hub-Signature-256: sha256=<hex>`.
 *
 * Algoritmo:
 *   expected = HMAC-SHA256(appSecret, rawRequestBody)
 *   compara com o valor recebido em tempo constante (timingSafeEqual).
 *
 * Por que tempo constante?
 * Para evitar ataques de timing que conseguem inferir o segredo a partir
 * do tempo de resposta de uma comparacao byte-a-byte tradicional.
 *
 * Doc:
 *   https://developers.facebook.com/docs/graph-api/webhooks/getting-started#validating-payloads
 */
export class SignatureValidator {
  constructor(private readonly appSecret: string) {}

  isValid(rawBody: Buffer | undefined, signatureHeader: string | undefined): boolean {
    if (!rawBody || !signatureHeader) return false;
    if (!signatureHeader.startsWith('sha256=')) return false;

    const received = signatureHeader.slice('sha256='.length);
    const expected = crypto
      .createHmac('sha256', this.appSecret)
      .update(rawBody)
      .digest('hex');

    // Os buffers precisam ter o mesmo tamanho para o timingSafeEqual.
    const a = Buffer.from(received, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length) return false;

    return crypto.timingSafeEqual(a, b);
  }
}
