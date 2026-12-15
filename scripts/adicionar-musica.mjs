// Ferramenta de desenvolvimento: node scripts/adicionar-musica.mjs <link ou ID> <apelido> <pin>
// Se o apelido ainda não existe, a conta é criada.
import { io } from 'socket.io-client';

const [link, nickname, pin] = process.argv.slice(2);
if (!link || !nickname || !pin) {
  console.error('Uso: node scripts/adicionar-musica.mjs <link ou ID> <apelido> <pin>');
  process.exit(1);
}

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

const post = (path, body) =>
  fetch(`${API_URL}/users/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null);

let response = await post('login', { nickname, pin });
// apelido novo: cria a conta (se o apelido já existe, o PIN é que está errado)
if (response?.status === 401) response = await post('register', { nickname, pin, avatar: '🎵' });

if (!response?.ok) {
  console.error(response ? `Login recusado (${response.status})` : 'Não foi possível conectar na API');
  process.exit(1);
}
const { token } = await response.json();

const socket = io(API_URL, { timeout: 5000 });
let sent = false;

function finish(message, code = 0) {
  console.log(message);
  socket.close();
  process.exit(code);
}

socket.on('connect', () => socket.emit('room:join', {}));
socket.on('room:state', ({ currentTrack, queue }) => {
  if (sent) finish(`Adicionada. Tocando: ${currentTrack?.title} (${queue.length} na espera)`);
  sent = true;
  socket.emit('queue:add', { youtubeUrlOrId: link, userToken: token });
});
socket.on('error:notification', (error) => finish(error.message, 1));
socket.on('connect_error', () => finish('Não foi possível conectar na API', 1));
