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
const { loginUser, registerUser, readUserToken } = await import('./user.service.js');
const { userRepository } = await import('./user.repository.js');
const { isHostOfRoom } = await import('../rooms/room.service.js');

const ana = {
  id: '11111111-1111-4111-8111-111111111111',
  nickname: 'Ana',
  nicknameKey: 'ana',
  pinHash: hashPin('1234'),
  avatar: '🎸',
  createdAt: new Date(),
};

// substitui o banco: o teste não precisa do Postgres
function fakeUsers(t: TestContext, found: typeof ana | undefined) {
  t.mock.method(userRepository, 'findByKey', async () => found);
}

const session = { id: ana.id, nickname: 'Ana', avatar: '🎸' };

test('o cadastro guarda só o hash do PIN', async (t) => {
  const create = t.mock.method(userRepository, 'create', async () => ana).mock;
  const result = await registerUser({ nickname: 'Ana', pin: '1234', avatar: '🎸' });

  assert.deepEqual(result.user, session);
  const [saved] = create.calls[0]!.arguments as unknown as [typeof ana];
  assert.equal(saved.nicknameKey, 'ana');
  assert.notEqual(saved.pinHash, '1234');
});

test('entra com o PIN certo, sem diferenciar maiúsculas', async (t) => {
  fakeUsers(t, ana);
  assert.deepEqual((await loginUser({ nickname: 'ANA', pin: '1234' })).user, session);
});

test('PIN errado e apelido inexistente dão o mesmo erro, e o login não cria conta', async (t) => {
  const create = t.mock.method(userRepository, 'create', async () => ana).mock;
  const expected = { statusCode: 401, message: 'Apelido ou PIN incorretos' };

  fakeUsers(t, ana);
  await assert.rejects(loginUser({ nickname: 'Ana', pin: '9999' }), expected);
  fakeUsers(t, undefined);
  await assert.rejects(loginUser({ nickname: 'Anna', pin: '1234' }), expected);
  assert.equal(create.callCount(), 0);
});

test('o token identifica a pessoa e não dá poder de host', async (t) => {
  fakeUsers(t, ana);
  const { token } = await loginUser({ nickname: 'Ana', pin: '1234' });

  assert.deepEqual(readUserToken(token), session);
  assert.equal(isHostOfRoom(token, ana.id), false);
  assert.equal(readUserToken(`${token}x`), null);
  // o token do host é assinado com o mesmo segredo, mas não é de uma pessoa
  assert.equal(readUserToken(jwt.sign({ roomId: ana.id }, JWT_SECRET)), null);
});
