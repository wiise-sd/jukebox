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

async function post(path: 'login' | 'register', body: object) {
  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://localhost:${port}/users/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return response.status;
}

const login = (nickname: string, pin: string) => post('login', { nickname, pin });
const register = (nickname: string, pin = '1234') =>
  post('register', { nickname, pin, avatar: '🎸' });

test('cadastra, entra e recusa o que não confere', async () => {
  assert.equal(await login(`${PREFIX} Ana`, '1234'), 401); // ainda não existe
  assert.equal(await register(`${PREFIX} Ana`), 201);
  assert.equal(await register(`  ${PREFIX.toUpperCase()}   ANA `), 409);
  assert.equal(await login(`${PREFIX} ana`, '1234'), 200);
  assert.equal(await login(`${PREFIX} Ana`, '9999'), 401);
  assert.equal(await register(`${PREFIX} Eva`, '12345'), 400);
});

// quem garante é o UNIQUE do banco, sem consulta antes: não há janela para corrida
test('dois cadastros simultâneos criam uma conta só', async () => {
  const statuses = await Promise.all([register(`${PREFIX} Bia`), register(`${PREFIX} Bia`)]);
  assert.deepEqual(statuses.sort(), [201, 409]);
});

test('muitos erros bloqueiam só aquele apelido', async () => {
  const caio = `${PREFIX} Caio`;
  await register(caio);

  for (let i = 0; i < 10; i++) assert.equal(await login(caio, '0000'), 401);
  assert.equal(await login(caio, '1234'), 429);
  assert.equal(await register(`${PREFIX} Duda`), 201);
  assert.equal(await login(`${PREFIX} Duda`, '1234'), 200);
});

// fica por último: gasta o limite de criação deste IP
test('limita as contas criadas por IP, sem contar as recusadas', async () => {
  const statuses: number[] = [];
  for (let i = 0; i < 31; i++) statuses.push(await register(`${PREFIX} n${i}`));

  // Ana, Bia, Caio e Duda já contaram: restam 26 das 30
  assert.equal(statuses.filter((status) => status === 201).length, 26);
  assert.equal(statuses.at(-1), 429);
});
