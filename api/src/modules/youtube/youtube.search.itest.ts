// Precisa das variáveis do .env (não usa banco nem a internet).
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

process.env.YOUTUBE_API = 'chave-de-teste';
const { searchWithCache } = await import('./youtube.search.js');

test('repetir a busca usa o cache e não gasta cota', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async () =>
    Response.json({
      items: [
        {
          id: { videoId: 'video-00001' },
          snippet: {
            title: 'Don&#39;t Stop &amp; Go',
            channelTitle: 'Canal',
            thumbnails: { medium: { url: 'https://example.com/t.jpg' } },
          },
        },
      ],
    }),
  );

  const first = await searchWithCache('Queen  Live');
  const second = await searchWithCache('queen live');

  assert.equal(first.cached, false);
  assert.equal(second.cached, true);
  assert.equal(second.results[0]?.title, "Don't Stop & Go");
  assert.equal(fetchMock.mock.callCount(), 1);

  const [url, init] = fetchMock.mock.calls[0]!.arguments as [string, RequestInit];
  assert.ok(!url.includes('chave-de-teste'), 'a chave não vai na URL');
  assert.equal(new Headers(init.headers).get('X-Goog-Api-Key'), 'chave-de-teste');
});
