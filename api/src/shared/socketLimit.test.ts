import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clientIp, createLimiter } from './socketLimit.js';

test('bloqueia acima do limite e libera na janela seguinte', () => {
  const allow = createLimiter({ limit: 2, windowMs: 1000 });

  assert.deepEqual([allow('a', 0), allow('a', 10), allow('a', 20)], [true, true, false]);
  assert.equal(allow('b', 20), true); // cada chave tem a sua contagem
  assert.equal(allow('a', 1000), true);
});

test('só confia no X-Forwarded-For atrás de um proxy', () => {
  const handshake = { address: '172.18.0.5', headers: { 'x-forwarded-for': '1.1.1.1, 10.0.0.7' } };

  assert.equal(clientIp(handshake, 0), '172.18.0.5');
  assert.equal(clientIp(handshake, 1), '10.0.0.7'); // 1.1.1.1 veio do cliente
  assert.equal(clientIp({ address: '172.18.0.5', headers: {} }, 1), '172.18.0.5');
});
