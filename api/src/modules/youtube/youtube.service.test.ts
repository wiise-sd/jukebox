import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractVideoId } from './youtube.service.js';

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
