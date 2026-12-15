/**
 * Votação para pular: quem está na sala e quem votou na música atual.
 * Fica em memória: reiniciar a API zera tudo, e um voto só vale enquanto a música toca.
 */

/** Quem saiu há menos que isto ainda conta: bloquear a tela do celular desconecta. */
export const GRACE_MS = 2 * 60_000;
const MIN_VOTES = 2; // ninguém pula sozinho

interface Presence {
  connections: number; // a mesma pessoa pode ter duas abas
  leftAt: number; // só vale quando `connections` é 0
}

const presentByRoom = new Map<string, Map<string, Presence>>();
const ballotByRoom = new Map<string, { itemId: string; voters: Set<string> }>();

export function enter(roomSlug: string, userId: string): void {
  const users = presentByRoom.get(roomSlug) ?? new Map<string, Presence>();
  presentByRoom.set(roomSlug, users);

  const presence = users.get(userId) ?? { connections: 0, leftAt: 0 };
  presence.connections += 1;
  users.set(userId, presence);
}

export function leave(roomSlug: string, userId: string, now = Date.now()): void {
  const presence = presentByRoom.get(roomSlug)?.get(userId);
  if (!presence) return;

  presence.connections -= 1;
  if (presence.connections === 0) presence.leftAt = now;
}

export function isPresent(roomSlug: string, userId: string, now = Date.now()): boolean {
  const presence = presentByRoom.get(roomSlug)?.get(userId);
  return !!presence && (presence.connections > 0 || now - presence.leftAt < GRACE_MS);
}

/** Registrar de novo o mesmo voto não muda nada. Música nova começa do zero. */
export function addVote(roomSlug: string, itemId: string, userId: string): void {
  let ballot = ballotByRoom.get(roomSlug);
  if (ballot?.itemId !== itemId) {
    ballot = { itemId, voters: new Set() };
    ballotByRoom.set(roomSlug, ballot);
  }
  ballot.voters.add(userId);
}

/** Maioria dos presentes, nunca menos que `MIN_VOTES`. */
export function votesNeeded(present: number): number {
  return Math.max(MIN_VOTES, Math.floor(present / 2) + 1);
}

/** Placar de uma música. Só contam os votos de quem está presente. */
export function tally(roomSlug: string, itemId: string, now = Date.now()) {
  const users = [...(presentByRoom.get(roomSlug)?.keys() ?? [])];
  const present = users.filter((userId) => isPresent(roomSlug, userId, now));
  const ballot = ballotByRoom.get(roomSlug);
  const votes =
    ballot?.itemId === itemId ? present.filter((userId) => ballot.voters.has(userId)).length : 0;

  return { votes, needed: votesNeeded(present.length) };
}
