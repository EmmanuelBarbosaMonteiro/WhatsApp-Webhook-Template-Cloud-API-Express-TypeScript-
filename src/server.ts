import { createApp } from './app';
import { loadConfig } from './config/env';
import { logger } from './utils/logger';

/**
 * Entry point. Mantemos separado de `app.ts` para permitir importar a app
 * em testes (supertest) sem subir o listener TCP.
 */
function main(): void {
  const config = loadConfig();
  const app = createApp(config);

  app.listen(config.port, () => {
    logger.info(`Servidor rodando em http://localhost:${config.port}`);
    logger.info('Endpoints:');
    logger.info('  GET  /health');
    logger.info('  GET  /webhook        (verificacao - configure no App Dashboard da Meta)');
    logger.info('  POST /webhook        (eventos)');
    logger.info('  POST /messages/text');
    logger.info('  POST /messages/template');
  });
}

main();
