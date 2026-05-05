# WhatsApp Webhook Template (Cloud API + Express + TypeScript)

Template de referencia para receber e enviar mensagens via **WhatsApp Cloud API** da Meta.
Estrutura organizada por camadas seguindo **SOLID**, comentada em PT-BR para servir
como base de estudo e ponto de partida para projetos da equipe.

---

## Sumario

- [Arquitetura](#arquitetura)
- [Pre-requisitos](#pre-requisitos)
- [Setup](#setup)
- [Como expor o webhook localmente](#como-expor-o-webhook-localmente)
- [Cadastrando o webhook no App Dashboard da Meta](#cadastrando-o-webhook-no-app-dashboard-da-meta)
- [Endpoints](#endpoints)
- [Conceitos importantes](#conceitos-importantes)
- [Referencias oficiais Meta](#referencias-oficiais-meta)
- [Estrutura de pastas](#estrutura-de-pastas)

---

## Arquitetura

```
              +-------------------+
   GET/POST   |     Express       |
  ----------->|     (routes)      |
              +---------+---------+
                        |
                        v
              +-------------------+
              |   Controllers     |  -> validam entrada/HTTP
              +---------+---------+
                        |
                        v
              +-------------------+
              |     Services      |  -> regras / integracao Graph API
              +---------+---------+
                        |
                        v
              +-------------------+
              | Graph API (Meta)  |
              +-------------------+
```

Principios aplicados:

| Sigla | Onde aparece |
| ----- | ------------ |
| **S**RP | Cada classe tem uma responsabilidade (`SignatureValidator`, `WebhookVerifier`, `MessageSender`...). |
| **O**CP | Para suportar novos tipos de mensagem, basta criar um novo metodo em `MessageSender` ou um novo handler em `WebhookEventProcessor`, sem alterar os existentes. |
| **L**SP | Os controllers dependem de tipos publicos das classes; qualquer subclasse compativel funciona. |
| **I**SP | Tipos do payload sao quebrados em interfaces pequenas em `types/whatsapp.types.ts`. |
| **D**IP | Controllers recebem services via construtor (composition root em `app.ts`), nao instanciam dependencias diretamente. |

---

## Pre-requisitos

- Node.js >= 18.17
- Conta na **Meta for Developers** com um App do tipo **Business** e produto **WhatsApp** adicionado
- Numero de teste (a Meta fornece um gratuito) ou numero proprio aprovado
- `ngrok` (ou similar) para expor `localhost` durante desenvolvimento

---

## Setup

```bash
# 1. Instalar dependencias
npm install

# 2. Copiar variaveis de ambiente
cp .env.example .env
# Edite .env preenchendo: WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID,
# WEBHOOK_VERIFY_TOKEN (qualquer string que voce inventar) e META_APP_SECRET.

# 3. Modo dev (hot reload)
npm run dev

# 4. Build / producao
npm run build
npm start
```

Onde achar cada credencial:

| Variavel | Onde encontrar |
| -------- | -------------- |
| `WHATSAPP_ACCESS_TOKEN` | App Dashboard > WhatsApp > **API Setup** > Temporary access token (24h) **OU** crie um System User token permanente em Business Settings. |
| `WHATSAPP_PHONE_NUMBER_ID` | App Dashboard > WhatsApp > API Setup > **Phone number ID** |
| `WEBHOOK_VERIFY_TOKEN` | Voce inventa. O mesmo valor vai no `.env` e no campo "Verify token" do painel. |
| `META_APP_SECRET` | App Dashboard > **Settings > Basic** > App Secret (clique em "Show"). |

---

## Como expor o webhook localmente

A Meta exige URL **publica HTTPS**. Use o `ngrok`:

```bash
ngrok http 3000
# Copie a URL https://xxxx.ngrok-free.app
```

Sua URL de callback sera: `https://xxxx.ngrok-free.app/webhook`

---

## Cadastrando o webhook no App Dashboard da Meta

1. Acesse seu App em https://developers.facebook.com/apps
2. WhatsApp > **Configuration** > Webhook > **Edit**
3. **Callback URL**: `https://xxxx.ngrok-free.app/webhook`
4. **Verify token**: o mesmo valor de `WEBHOOK_VERIFY_TOKEN` no seu `.env`
5. Clique em **Verify and Save** -> a Meta dispara um GET; o servidor responde com `hub.challenge` e o cadastro e aceito.
6. Em seguida, em **Webhook fields**, assine pelo menos `messages`.

---

## Endpoints

### `GET /health`
Healthcheck simples. Retorna `{ "status": "ok" }`.

### `GET /webhook`
Handshake da Meta. Recebe `hub.mode`, `hub.verify_token`, `hub.challenge`.
Voce nunca chama essa rota manualmente em producao - apenas a Meta usa.

### `POST /webhook`
Recebe os eventos. Valida a assinatura `X-Hub-Signature-256` e responde **200** imediatamente.

### `POST /messages/text`
Envia uma mensagem de texto (so funciona dentro da janela de 24h apos o cliente ter mandado msg).

```bash
curl -X POST http://localhost:3000/messages/text \
  -H "Content-Type: application/json" \
  -d '{
    "to": "5511999999999",
    "body": "Ola da API!"
  }'
```

### `POST /messages/template`
Envia um template aprovado. Unica forma de **iniciar** uma conversa.

```bash
curl -X POST http://localhost:3000/messages/template \
  -H "Content-Type: application/json" \
  -d '{
    "to": "5511999999999",
    "templateName": "hello_world",
    "languageCode": "en_US"
  }'
```

> O numero `to` deve estar no formato **E.164 sem `+`** (ex: `5511999999999`).
> Em modo de desenvolvimento, o numero precisa estar adicionado em
> *App Dashboard > WhatsApp > API Setup > Recipient phone numbers*.

---

## Conceitos importantes

### 1. Janela de 24h
Voce so pode enviar mensagens livres (texto, midia) durante 24h apos a ultima
mensagem do cliente. Fora disso, **so templates aprovados**.
> Doc: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-message-templates

### 2. Verificacao de assinatura (HMAC)
Todo POST do webhook traz `X-Hub-Signature-256: sha256=<hex>`. O hex e
`HMAC-SHA256(appSecret, rawBody)`. **Sempre** valide com `crypto.timingSafeEqual`.
Codigo: `src/services/SignatureValidator.ts`.

### 3. Responder 200 em ate 5s
A Meta reentrega o evento se voce demorar. Por isso o controller responde 200
**antes** de processar o payload. Em producao, jogue o evento numa fila
(BullMQ/SQS/Rabbit) para processar com retry idempotente usando `message.id`.

### 4. Idempotencia
Reentregas vao acontecer. Use `message.id` (ou `status.id`) como chave unica
para nao processar o mesmo evento duas vezes.

### 5. Codigos de erro
A Graph API retorna codigos de erro padronizados. Decore os mais comuns:
- `100` parametro invalido
- `131030` numero do destinatario nao esta na lista de teste
- `131047` fora da janela de 24h
- `132001` template nao existe ou nao foi aprovado
- `190` access token expirado
> Tabela completa: https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes

---

## Referencias oficiais Meta

> A doc da Meta e a fonte da verdade. Salvem nos favoritos.

### WhatsApp Cloud API
- Visao geral: https://developers.facebook.com/docs/whatsapp/cloud-api
- Get started: https://developers.facebook.com/docs/whatsapp/cloud-api/get-started
- Reference de mensagens: https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages
- Tipos de mensagem (texto, midia, interactive, location, contacts...): https://developers.facebook.com/docs/whatsapp/cloud-api/messages
- Templates: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-message-templates
- Codigos de erro: https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes

### Webhooks
- Como funciona (Graph): https://developers.facebook.com/docs/graph-api/webhooks
- Getting started: https://developers.facebook.com/docs/graph-api/webhooks/getting-started
- Validacao de payload (HMAC): https://developers.facebook.com/docs/graph-api/webhooks/getting-started#validating-payloads
- Webhooks WhatsApp - componentes do payload: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks/components
- Exemplos de payload: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks/payload-examples
- Campos assinaveis: https://developers.facebook.com/docs/graph-api/webhooks/reference/whatsapp-business-account

### Autenticacao / tokens
- System User (token permanente): https://developers.facebook.com/docs/whatsapp/business-management-api/get-started
- Permissoes (whatsapp_business_messaging, whatsapp_business_management): https://developers.facebook.com/docs/permissions/reference

### Graph API (geral)
- Versionamento e changelog: https://developers.facebook.com/docs/graph-api/changelog
- Explorer (testar requests): https://developers.facebook.com/tools/explorer

### Ferramentas uteis
- Webhook tester (CLI da Meta): https://developers.facebook.com/docs/development/build-and-test/webhooks
- ngrok: https://ngrok.com/docs/getting-started

---

## Estrutura de pastas

```
src/
  config/
    env.ts                       # leitura/validacao de .env (fail-fast)
  controllers/
    WebhookController.ts         # GET verify + POST events
    MessageController.ts         # rotas de envio
  middlewares/
    rawBody.ts                   # captura raw body para HMAC
    errorHandler.ts              # erros globais, repassa erros da Graph API
  routes/
    webhook.routes.ts
    message.routes.ts
  services/
    SignatureValidator.ts        # HMAC SHA-256 timing-safe
    WebhookVerifier.ts           # handshake hub.verify_token
    WebhookEventProcessor.ts     # roteamento de eventos (PONTO DE EXTENSAO)
    WhatsAppApiClient.ts         # cliente axios da Graph API
    MessageSender.ts             # envia texto / template
  types/
    whatsapp.types.ts            # tipagem do payload e dos inputs
  utils/
    logger.ts
  app.ts                         # composition root (DI manual)
  server.ts                      # entry point (listen)
```

---

## Onde voce vai querer mexer primeiro?

1. **`WebhookEventProcessor.handleIncomingMessage`** - regra do que fazer quando chegar uma mensagem (salvar em DB, chamar bot, etc.).
2. **`WebhookEventProcessor.handleStatusUpdate`** - atualizar status de envio na sua base.
3. **`MessageSender`** - adicionar metodos para `image`, `document`, `interactive` (botoes/listas).

Boa codada! Em caso de duvida sobre payload/erro, **leia a doc da Meta linkada acima antes de perguntar** - 90% das duvidas estao la.
