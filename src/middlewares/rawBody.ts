import type { Request, Response, NextFunction } from 'express';
import express from 'express';

/**
 * Middleware que captura o RAW body do POST do webhook.
 *
 * POR QUE ISSO E NECESSARIO?
 * A Meta envia o header `X-Hub-Signature-256` que e um HMAC SHA-256 calculado
 * sobre os bytes EXATOS do corpo da requisicao. Se o Express fizer parse JSON
 * antes (mudando espacos, ordem de chaves, etc.) o HMAC nao bate mais.
 *
 * Solucao: usar `express.json` com a opcao `verify` para guardar o buffer
 * original em `req.rawBody`, e so depois fazer o parse.
 *
 * Doc: https://developers.facebook.com/docs/graph-api/webhooks/getting-started#payload
 */

declare module 'express-serve-static-core' {
  interface Request {
    rawBody?: Buffer;
  }
}

export const rawBodyJson = express.json({
  verify: (req: Request, _res: Response, buf: Buffer) => {
    // Guardamos uma copia do buffer cru para validacao posterior do HMAC.
    req.rawBody = Buffer.from(buf);
  },
});

// Re-export para clareza no app.ts
export function attachRawBody(_req: Request, _res: Response, next: NextFunction) {
  next();
}
