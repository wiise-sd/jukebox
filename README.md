# Jukebox Colaborativo (YouTube)

Arquitetura e decisões em [.docs/plan.md](.docs/plan.md).

## Configuração

Preencha no `.env` da raiz as variáveis listadas em `.env.example`.

## Desenvolvimento

```bash
docker compose up -d db

cd api && npm install && npm run db:migrate && npm run db:seed && npm run dev
cd web && npm install && npm run dev
```

Web em http://localhost:5173 (convidado) e http://localhost:5173/host (player).
O Vite repassa `/api` e `/socket.io` para a API na porta 3000.

## Produção (Docker)

```bash
docker compose up -d --build
```

Aplicação em http://localhost:8080.
