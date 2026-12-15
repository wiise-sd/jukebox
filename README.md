# Pula Essa

Jukebox colaborativo com YouTube: os convidados adicionam músicas pelo celular e o host toca.

Arquitetura e decisões em [.docs/plan.md](.docs/plan.md).

## Configuração

Preencha no `.env` da raiz as variáveis listadas em `.env.example`.

## Desenvolvimento

```bash
docker compose up -d db

npm install                # na raiz: instala shared, api e web
npm run db:migrate --workspace=api
npm run db:seed --workspace=api
npm run dev:api            # em um terminal
npm run dev:web            # em outro
```

Web em http://localhost:5173 (convidado) e http://localhost:5173/host (player).
O Vite repassa `/api` e `/socket.io` para a API na porta 3001.

### Desenvolvimento com Docker

Sobe banco, API e web com hot reload, sem instalar nada além do Docker:

```bash
docker compose -f docker-compose.dev.yml up
```

Web em http://localhost:5173 e API em http://localhost:3001. Use `API_PORT` e `WEB_PORT` se as portas estiverem ocupadas e `LAN_IP=<ip do computador>` para o QR Code funcionar no celular.
Esta stack tem banco próprio (`pula-essa-dev`) e usa a porta 5433 como o `docker-compose.yml`: rode uma por vez.

## Produção (Docker)

```bash
docker compose up -d --build
```

Aplicação em http://localhost:8080.
