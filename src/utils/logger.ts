/**
 * Logger minimalista. Em producao troque por pino/winston.
 * Mantido aqui para nao acoplar o template a uma lib especifica.
 */
export const logger = {
  info: (msg: string, meta?: unknown) => console.log(`[INFO] ${msg}`, meta ?? ''),
  warn: (msg: string, meta?: unknown) => console.warn(`[WARN] ${msg}`, meta ?? ''),
  error: (msg: string, meta?: unknown) => console.error(`[ERROR] ${msg}`, meta ?? ''),
};
