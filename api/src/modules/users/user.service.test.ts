import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import jwt from 'jsonwebtoken';
import { hashPin } from '../../shared/pin.js';

// env.ts valida as variáveis ao ser importado: definir antes e importar depois
const JWT_SECRET = 'segredo-somente-para-testes-0123456789';
Object.assign(process.env, {
  DATABASE_URL: 'postgres://teste:teste@localhost:1/teste',
  HOST_PIN: '1234',
  JWT_SECRET,
});
const { loginUser, readUserToken } = await import('./user.service.js');
const { userRepository } = await import('./user.repository.js');
const { isHostOfRoom } = await import('../rooms/room.service.js');

const ana = {
  id: '11111111-1111-4111-8111-111111111111',
  nickname: 'Ana',
  nicknameKey: 'ana',
  pinHash: hashPin('1234'),
  createdAt: new Date(),
};

// substitui o banco: o teste não precisa do Postgres
function fakeUsers(t: TestContext, found: typeof ana | undefined) {
  t.mock.method(userRepository, 'findByKey', async () => found);
  return t.mock.method(userRepository, 'create', async () => ana).mock;
}

test('apelido novo cria a conta, guardando só o hash do PIN', async (t) => {
  const create = fakeUsers(t, undefined);
  const result = await loginUser({ nickname: 'Ana', pin: '1234' });

  assert.equal(result.created, true);
  const [saved] = create.calls[0]!.arguments as unknown as [typeof ana];
  assert.equal(saved.nicknameKey, 'ana');
  assert.notEqual(saved.pinHash, '1234');
});

test('apelido existente entra com o PIN certo, sem diferenciar maiúsculas', async (t) => {
  const create = fakeUsers(t, ana);
  const result = await loginUser({ nickname: 'ANA', pin: '1234' });

  assert.equal(result.created, false);
  assert.deepEqual(result.user, { id: ana.id, nickname: 'Ana' });
  assert.equal(create.callCount(), 0);
});

test('PIN errado é recusado', async (t) => {
  fakeUsers(t, ana);
  await assert.rejects(loginUser({ nickname: 'Ana', pin: '9999' }), { statusCode: 401 });
});

test('o token identifica a pessoa e não dá poder de host', async (t) => {
  fakeUsers(t, ana);
  const { token } = await loginUser({ nickname: 'Ana', pin: '1234' });

  assert.deepEqual(readUserToken(token), { id: ana.id, nickname: 'Ana' });
  assert.equal(isHostOfRoom(token, ana.id), false);
  assert.equal(readUserToken(`${token}x`), null);
  // o token do host é assinado com o mesmo segredo, mas não é de uma pessoa
  assert.equal(readUserToken(jwt.sign({ roomId: ana.id }, JWT_SECRET)), null);
});
