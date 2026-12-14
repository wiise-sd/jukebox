import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hashPin, verifyPin } from './pin.js';

test('aceita só o PIN correto', () => {
  const stored = hashPin('1234');
  assert.equal(verifyPin('1234', stored), true);
  assert.equal(verifyPin('4321', stored), false);
});

test('o mesmo PIN gera hashes diferentes', () => {
  assert.notEqual(hashPin('1234'), hashPin('1234'));
});

test('hash malformado é recusado sem lançar erro', () => {
  for (const stored of ['', 'sem-separador', 'abcd:', 'abcd:1234']) {
    assert.equal(verifyPin('1234', stored), false, stored);
  }
});
