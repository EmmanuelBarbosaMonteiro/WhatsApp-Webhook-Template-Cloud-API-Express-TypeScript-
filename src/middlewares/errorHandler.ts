import type { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { logger } from '../utils/logger';

/**
 * Handler global de erros.
 *
 * Para erros vindos da Graph API (axios), repassamos o status e a estrutura
 * `error` que a Meta retorna - assim o dev consegue debugar codigos como:
 *   100 (Invalid parameter), 131030 (recipient not in allowed list),
 *   132001 (template does not exist), 190 (token expirado), etc.
 *
 * Tabela de erros: https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (axios.isAxiosError(err) && err.response) {
    logger.error('Erro da Graph API', { status: err.response.status, data: err.response.data });
    res.status(err.response.status).json(err.response.data);
    return;
  }

  logger.error('Erro nao tratado', err);
  res.status(500).json({ error: 'Internal Server Error' });
}
