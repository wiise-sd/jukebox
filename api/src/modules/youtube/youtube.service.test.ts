import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractVideoId, resolveVideo } from './youtube.service.js';

const ID = 'dQw4w9WgXcQ';

test('aceita os formatos conhecidos', () => {
  for (const input of [
    ID,
    `  https://www.youtube.com/watch?v=${ID}&t=30s `,
    `https://youtu.be/${ID}?si=abc`,
    `https://m.youtube.com/shorts/${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/live/${ID}`,
    `youtu.be/${ID}`,
    `www.youtube.com/watch?v=${ID}`,
  ]) {
    assert.equal(extractVideoId(input), ID, input);
  }
});

test('rejeita o resto', () => {
  for (const input of [
    'musica legal',
    'https://vimeo.com/123456',
    'vimeo.com/123456',
    `https://youtube.com.malicioso.com/watch?v=${ID}`,
    'https://www.youtube.com/watch?v=curto',
    `ftp://youtube.com/watch?v=${ID}`,
  ]) {
    assert.equal(extractVideoId(input), null, input);
  }
});

test('resolveVideo junta o ID com os dados do oEmbed', async (t) => {
  const thumb = `https://i.ytimg.com/vi/${ID}/hqdefault.jpg`;
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ title: 'Música', thumbnail_url: thumb }),
  );

  assert.deepEqual(await resolveVideo(`youtu.be/${ID}`), {
    youtubeVideoId: ID,
    title: 'Música',
    thumbnailUrl: thumb,
  });
});

test('resolveVideo recusa entrada inválida sem chamar o YouTube', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({}));

  await assert.rejects(resolveVideo('musica legal'), { statusCode: 422 });
  assert.equal(fetchMock.mock.callCount(), 0);
});
