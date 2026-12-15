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

## Produção (Docker)

```bash
docker compose up -d --build
```

Aplicação em http://localhost:8080.
