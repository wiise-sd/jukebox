// Teste de integração: precisa do Postgres no ar e das migrações aplicadas.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { like } from 'drizzle-orm';
import { app } from '../../app.js';
import { db } from '../../config/database.js';
import { users } from '../../db/schema.js';
import { userRepository } from './user.repository.js';
import { loginUser } from './user.service.js';

const PREFIX = `t-${randomUUID().slice(0, 8)}`;
let server: Server;

before(async () => {
  server = app.listen(0); // porta livre qualquer
  await once(server, 'listening');
});

after(async () => {
  server.close();
  await db.delete(users).where(like(users.nicknameKey, `${PREFIX}%`));
  await db.$client.end();
});

async function login(nickname: string, pin: string) {
  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://localhost:${port}/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname, pin }),
  });
  return response.status;
}

test('cria a conta, entra de novo e recusa o PIN errado', async () => {
  assert.equal(await login(`${PREFIX} Ana`, '1234'), 201);
  assert.equal(await login(`  ${PREFIX.toUpperCase()}   ANA `, '1234'), 200);
  assert.equal(await login(`${PREFIX} Ana`, '9999'), 401);
  assert.equal(await login(`${PREFIX} Ana`, 'abcd'), 400);
});

test('dois cadastros simultâneos criam uma conta só', async (t) => {
  // força a disputa: as duas primeiras consultas respondem "não existe", como se
  // ambas tivessem lido antes de alguém gravar. Sem isso o resultado depende da sorte
  const find = userRepository.findByKey;
  let calls = 0;
  t.mock.method(userRepository, 'findByKey', async (key: string) =>
    ++calls <= 2 ? undefined : find(key),
  );

  const results = await Promise.allSettled([
    loginUser({ nickname: `${PREFIX} Bia`, pin: '1111' }),
    loginUser({ nickname: `${PREFIX} Bia`, pin: '2222' }),
  ]);

  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  const [refused] = results.filter((r) => r.status === 'rejected');
  assert.equal(refused?.reason.statusCode, 401);
});

test('muitos erros bloqueiam só aquele apelido', async () => {
  const caio = `${PREFIX} Caio`;
  await login(caio, '1234');

  for (let i = 0; i < 10; i++) assert.equal(await login(caio, '0000'), 401);
  assert.equal(await login(caio, '1234'), 429);
  assert.equal(await login(`${PREFIX} Duda`, '1234'), 201);
});
