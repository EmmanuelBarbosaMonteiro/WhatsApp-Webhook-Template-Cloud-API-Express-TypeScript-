import type { Request, Response, NextFunction } from 'express';
import type { MessageSender } from '../services/MessageSender';

/**
 * Controller das rotas de envio.
 *
 * Endpoints expostos (didaticos):
 *   POST /messages/text      -> envia texto livre  (so na janela de 24h)
 *   POST /messages/template  -> envia template aprovado (sempre permitido)
 *
 * O controller NAO contem regra de negocio: apenas valida entrada e
 * delega ao MessageSender.
 */
export class MessageController {
  constructor(private readonly sender: MessageSender) {}

  sendText = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { to, body, previewUrl } = req.body ?? {};
      if (typeof to !== 'string' || typeof body !== 'string') {
        res.status(400).json({ error: 'Campos obrigatorios: to (string), body (string)' });
        return;
      }

      const data = await this.sender.sendText({ to, body, previewUrl });
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  };

  sendTemplate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { to, templateName, languageCode, components } = req.body ?? {};
      if (typeof to !== 'string' || typeof templateName !== 'string' || typeof languageCode !== 'string') {
        res.status(400).json({
          error: 'Campos obrigatorios: to (string), templateName (string), languageCode (string)',
        });
        return;
      }

      const data = await this.sender.sendTemplate({ to, templateName, languageCode, components });
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  };
}
