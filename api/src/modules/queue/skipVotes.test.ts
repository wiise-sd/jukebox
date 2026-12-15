import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { GRACE_MS, addVote, enter, leave, tally, votesNeeded } from './skipVotes.js';

// cada teste usa uma sala própria, porque o estado é do módulo
const room = (...users: string[]) => {
  const slug = randomUUID();
  for (const user of users) enter(slug, user);
  return slug;
};

test('precisa da maioria, e nunca de menos que 2', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 8].map(votesNeeded),
    [2, 2, 2, 2, 3, 3, 5],
  );
});

test('votar de novo não soma, e música nova começa do zero', () => {
  const slug = room('ana', 'bia');
  addVote(slug, 'musica-1', 'ana');
  addVote(slug, 'musica-1', 'ana');

  assert.equal(tally(slug, 'musica-1').votes, 1);
  assert.equal(tally(slug, 'musica-2').votes, 0);
  addVote(slug, 'musica-2', 'bia');
  assert.equal(tally(slug, 'musica-2').votes, 1);
});

test('quem saiu conta por 2 minutos, junto com o voto', () => {
  const slug = room('ana', 'bia', 'caio', 'duda');
  addVote(slug, 'musica', 'duda');
  leave(slug, 'duda', 1000);

  assert.deepEqual(tally(slug, 'musica', 1000 + GRACE_MS - 1), { votes: 1, needed: 3 });
  assert.deepEqual(tally(slug, 'musica', 1000 + GRACE_MS), { votes: 0, needed: 2 });
});

test('fechar uma de duas abas não tira a pessoa da sala', () => {
  const slug = room('ana', 'ana');
  addVote(slug, 'musica', 'ana');
  leave(slug, 'ana', 0);

  assert.equal(tally(slug, 'musica', GRACE_MS * 2).votes, 1);
});
