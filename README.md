# 🚨 ESP32 Presence Alarm

Sistema de alarme por presença construído com **ESP32-CAM** + **HLK-LD2420** (sensor radar mmWave) e uma API em **TypeScript + Fastify** que recebe os eventos, persiste no banco via **Prisma** e dispara alertas (log + webhook para Discord/Slack).

> Este repositório contém a API completa e funcional, o **firmware da ESP32-CAM em PlatformIO**, um **simulador de dispositivos** (para testar sem precisar do hardware) e a documentação de montagem do circuito.

<p align="center">
  <img src="docs/protoboard.jpg" alt="Protótipo montado em protoboard: ESP32-CAM + HLK-LD2420" width="600">
</p>

<p align="center">
  <img src="https://github.com/Diogovx/esp32-presence-alarm/actions/workflows/ci.yml/badge.svg">
  <img src="https://img.shields.io/badge/node-20.x-339933?logo=node.js&logoColor=white">
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6?logo=typescript&logoColor=white">
  <img src="https://img.shields.io/badge/Fastify-4.x-000000?logo=fastify&logoColor=white">
  <img src="https://img.shields.io/badge/Prisma-5.x-2D3748?logo=prisma&logoColor=white">
  <img src="https://img.shields.io/badge/PlatformIO-ESP32-orange?logo=platformio&logoColor=white">
  <img src="https://img.shields.io/badge/license-MIT-green">
</p>

## 🧩 Arquitetura

```
┌─────────────────┐      distância (cm)      ┌───────────────────────┐
│  HLK-LD2420      │ ───────────────────────▶ │                        │
│  (sensor radar)  │   POST /api/events/      │                        │
└─────────────────┘         presence           │                        │
                                                │   API (Fastify + TS)  │──▶ SQLite/Postgres
┌─────────────────┐      imagem (jpg)          │   + Prisma             │       (Events/Alerts)
│  ESP32-CAM       │ ───────────────────────▶  │                        │
│  (câmera)        │   POST /api/events/       │                        │──▶ Webhook (Discord/Slack)
└─────────────────┘         image              └───────────────────────┘
```

### Fluxo de ponta a ponta

1. O **HLK-LD2420** é configurado (via UART, na primeira vez) com uma faixa de distância de interesse. Sua saída digital **OT1** vai para `HIGH` sempre que detecta um alvo dentro dessa faixa.
2. A **ESP32-CAM** monitora esse pino continuamente. Ao ver `HIGH` (e respeitando um intervalo mínimo entre capturas, para não gerar spam), ela:
   - Captura uma foto (JPEG) com o sensor OV2640;
   - Envia essa foto via `POST /api/events/image` (multipart/form-data) para a API.
3. A **API** salva a foto em `uploads/`, cria um registro de `Event` no banco e imediatamente cria um `Alert` associado.
4. O `AlertService` dispara as notificações configuradas:
   - Log estruturado no console (nível `warn`);
   - Registro persistente na tabela `Alert` (com status `PENDING` → `NOTIFIED`/`FAILED`);
   - Webhook HTTP para Discord ou Slack, se `ALERT_WEBHOOK_URL` estiver configurada.
5. Você pode consultar o histórico a qualquer momento via `GET /api/events` e `GET /api/alerts`, ou abrir a imagem direto em `http://SEU_SERVIDOR:3000/uploads/nome-do-arquivo.jpg`.

> No firmware de exemplo deste repositório, o HLK-LD2420 só aciona a captura de foto (via GPIO). Se quiser também enviar a leitura de distância para `/api/events/presence`, dá pra ler os frames de dados do sensor pela UART — o protocolo dele é documentado no datasheet do fabricante (Hi-Link).

## 🛠️ Stack

- **Node.js + TypeScript**
- **Fastify** — API HTTP
- **Prisma ORM** — SQLite por padrão, Postgres via Docker Compose
- **Docker / Docker Compose**
- **@fastify/multipart** — upload de imagens
- Alertas: log no banco, `console.log`, webhook (Discord/Slack/genérico)

## 📂 Estrutura do projeto

```
src/
├── config/env.ts          # variáveis de ambiente centralizadas
├── plugins/prisma.ts      # integração do Prisma com o Fastify
├── routes/                # rotas HTTP (events, alerts)
├── services/               # regras de negócio (EventService, AlertService)
├── schemas/                # validação de payloads (JSON Schema do Fastify)
├── app.ts                  # monta a aplicação Fastify
└── server.ts                # ponto de entrada

prisma/schema.prisma        # modelos Event e Alert
simulator/simulate-device.ts # simula o HLK-LD2420 e a ESP32-CAM enviando dados
firmware/esp32_cam_client.ino # exemplo de referência do firmware real
```

## 🚀 Rodando localmente

### Pré-requisitos
- Node.js 20+
- npm

### Passos

```bash

npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env

# 3. Criar o banco (SQLite) e gerar o client do Prisma
npm run prisma:migrate

# 4. Subir a API em modo desenvolvimento
npm run dev
```

A API sobe em `http://localhost:3000`.

### Testando sem hardware (simulador)

Com a API rodando, em outro terminal:

```bash
npm run simulate
# ou definindo uma distância específica:
npm run simulate -- --distance=80
```

Isso vai:
1. Enviar um evento de presença simulado do HLK-LD2420.
2. Enviar uma imagem simulada do ESP32-CAM.
3. Você verá os logs de alerta no terminal da API e, se configurado, uma mensagem no seu Discord/Slack.

## 🐳 Rodando com Docker (API + Postgres)

```bash
docker compose up --build
```

> Se for usar Postgres, troque `provider = "sqlite"` para `provider = "postgresql"` em `prisma/schema.prisma` antes de subir o container (o `docker-compose.yml` já vem com a `DATABASE_URL` do Postgres configurada).

## 📡 Endpoints principais

| Método | Rota                     | Descrição                                            |
|--------|---------------------------|-------------------------------------------------------|
| POST   | `/api/events/presence`    | Recebe leitura de distância do HLK-LD2420             |
| POST   | `/api/events/image`       | Recebe upload de imagem do ESP32-CAM (multipart)      |
| GET    | `/api/events`             | Lista eventos (`?deviceType=RADAR|CAMERA&limit=50`)   |
| GET    | `/api/alerts`             | Lista alertas gerados                                  |
| GET    | `/api/alerts/:id`         | Detalhe de um alerta                                   |
| GET    | `/health`                 | Health check                                           |

### Exemplo — evento de presença

```bash
curl -X POST http://localhost:3000/api/events/presence \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "hlk-ld2420-sala", "distanceCm": 120}'
```

### Exemplo — upload de imagem

```bash
curl -X POST http://localhost:3000/api/events/image \
  -F "deviceId=esp32-cam-01" \
  -F "image=@caminho/para/foto.jpg"
```

## 🔔 Configurando o webhook de alerta (Discord/Slack)

No `.env`:

```bash
ALERT_WEBHOOK_URL=https://discord.com/api/webhooks/xxx/yyy
ALERT_WEBHOOK_PROVIDER=discord   # ou "slack" / "generic"
```

Sempre que um evento relevante chegar, a API envia automaticamente uma mensagem para esse webhook.

## 🔐 Autenticação dos dispositivos

Para proteger os endpoints usados pelo firmware, defina `DEVICE_API_KEY` no `.env`. Os dispositivos (e o simulador) devem enviar o header `x-api-key` com o mesmo valor. Se a variável ficar vazia, a autenticação fica desabilitada (útil em desenvolvimento).

## 🔌 Firmware (PlatformIO)

O firmware da ESP32-CAM fica em [`firmware/`](firmware/) como um projeto **PlatformIO** independente (não faz parte do build da API em Node).

```bash
cd firmware
pio run
pio run --target upload
pio device monitor
```

Instruções completas de montagem, pinagem e troubleshooting: [`firmware/README.md`](firmware/README.md).

## 📦 Estrutura completa do repositório

```
esp32-presence-alarm/
├── src/                    # código-fonte da API (Fastify + TS)
├── prisma/                 # schema do banco (Event, Alert)
├── simulator/               # simula os dispositivos sem precisar do hardware
├── firmware/                # projeto PlatformIO da ESP32-CAM
│   ├── platformio.ini
│   ├── include/config.h
│   └── src/main.cpp
├── docs/
│   ├── wiring-diagram.svg   # diagrama de ligação
│   └── protoboard.jpg       # foto do protótipo montado (adicione a sua)
├── docker-compose.yml
├── Dockerfile
└── README.md
```

## 🔭 Próximos passos (ideias de evolução)

- Painel web (dashboard) para visualizar eventos e imagens em tempo real
- WebSocket/SSE para notificações ao vivo no frontend
- Reconhecimento facial simples para diferenciar "morador" de "desconhecido"
- Testes automatizados (Vitest) para services e rotas
- Autenticação mais robusta (JWT) para o painel administrativo

## 📄 Licença

MIT
