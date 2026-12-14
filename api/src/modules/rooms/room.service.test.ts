import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { hashPin } from '../../shared/pin.js';

// env.ts valida as variáveis ao ser importado: definir antes e importar depois
Object.assign(process.env, {
  DATABASE_URL: 'postgres://teste:teste@localhost:1/teste',
  HOST_PIN: '1234',
  JWT_SECRET: 'segredo-somente-para-testes-0123456789',
});
const { authenticateHost, isHostOfRoom } = await import('./room.service.js');
const { roomRepository } = await import('./room.repository.js');

const room = {
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'principal',
  name: 'Principal',
  hostPinHash: hashPin('1234'),
  createdAt: new Date(),
};

// substitui a consulta ao banco: o teste não precisa do Postgres
function fakeRoom(t: TestContext, found: typeof room | undefined) {
  t.mock.method(roomRepository, 'findBySlug', async () => found);
}

test('PIN correto devolve um token válido só para a sala', async (t) => {
  fakeRoom(t, room);
  const result = await authenticateHost({ roomSlug: 'principal', pin: '1234' });

  assert.deepEqual(result.room, { id: room.id, slug: room.slug, name: room.name });
  assert.equal(isHostOfRoom(result.token, room.id), true);
  assert.equal(isHostOfRoom(result.token, '22222222-2222-4222-8222-222222222222'), false);
  assert.equal(isHostOfRoom(`${result.token}x`, room.id), false);
});

test('PIN errado e sala inexistente dão o mesmo erro', async (t) => {
  const expected = { statusCode: 401, message: 'PIN inválido' };

  fakeRoom(t, room);
  await assert.rejects(authenticateHost({ roomSlug: 'principal', pin: '9999' }), expected);

  fakeRoom(t, undefined);
  await assert.rejects(authenticateHost({ roomSlug: 'outra', pin: '1234' }), expected);
});
