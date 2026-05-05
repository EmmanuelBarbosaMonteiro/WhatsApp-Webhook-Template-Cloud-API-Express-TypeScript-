import 'dotenv/config';

/**
 * Configuracao centralizada das variaveis de ambiente.
 *
 * Por que existe esta camada?
 * - SRP: um unico ponto de leitura/validacao de env, evitando `process.env.X` espalhado.
 * - DIP: services recebem a config via injecao em vez de ler `process.env` diretamente,
 *   o que facilita testes (basta passar um objeto fake).
 *
 * REGRA: toda variavel obrigatoria deve falhar cedo (fail-fast) no boot.
 */

export interface AppConfig {
  port: number;
  whatsapp: {
    accessToken: string;
    phoneNumberId: string;
    graphApiVersion: string;
  };
  webhook: {
    verifyToken: string;
    appSecret: string;
  };
}

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`[config] Variavel de ambiente obrigatoria ausente: ${name}`);
  }
  return value;
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 3000),
    whatsapp: {
      accessToken: required('WHATSAPP_ACCESS_TOKEN'),
      phoneNumberId: required('WHATSAPP_PHONE_NUMBER_ID'),
      graphApiVersion: process.env.GRAPH_API_VERSION ?? 'v21.0',
    },
    webhook: {
      verifyToken: required('WEBHOOK_VERIFY_TOKEN'),
      appSecret: required('META_APP_SECRET'),
    },
  };
}
