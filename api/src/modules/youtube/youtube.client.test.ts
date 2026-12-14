import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { fetchVideoInfo } from './youtube.client.js';

const ID = 'dQw4w9WgXcQ';
const THUMB = `https://i.ytimg.com/vi/${ID}/hqdefault.jpg`;

// troca o fetch global só durante o teste; nada vai para a internet
function fakeFetch(t: TestContext, impl: () => Promise<Response>) {
  return t.mock.method(globalThis, 'fetch', impl);
}

test('retorna título (cortado em 255) e thumbnail', async (t) => {
  const fetchMock = fakeFetch(t, async () =>
    Response.json({ title: 'a'.repeat(300), thumbnail_url: THUMB }),
  );

  assert.deepEqual(await fetchVideoInfo(ID), { title: 'a'.repeat(255), thumbnailUrl: THUMB });

  const requested = new URL(String(fetchMock.mock.calls[0]?.arguments[0]));
  assert.equal(requested.searchParams.get('url'), `https://www.youtube.com/watch?v=${ID}`);
});

test('vídeo indisponível vira 422', async (t) => {
  for (const status of [400, 401, 403, 404]) {
    fakeFetch(t, async () => new Response('Bad Request', { status }));
    await assert.rejects(fetchVideoInfo(ID), { statusCode: 422 });
  }
});

test('falha do YouTube vira 502', async (t) => {
  const failures: Array<() => Promise<Response>> = [
    async () => new Response('erro', { status: 500 }),
    async () => new Response('<html>', { status: 200 }),
    async () => Response.json({ title: 'sem thumbnail' }),
    async () => {
      throw new TypeError('rede fora');
    },
  ];

  for (const failure of failures) {
    fakeFetch(t, failure);
    await assert.rejects(fetchVideoInfo(ID), { statusCode: 502 });
  }
});
