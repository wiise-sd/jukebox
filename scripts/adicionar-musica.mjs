// Ferramenta de desenvolvimento: node scripts/adicionar-musica.mjs <link ou ID> [nome]
import { io } from 'socket.io-client';

const [link, addedBy = 'Teste'] = process.argv.slice(2);
if (!link) {
  console.error('Uso: node scripts/adicionar-musica.mjs <link ou ID> [nome]');
  process.exit(1);
}

const socket = io(process.env.API_URL ?? 'http://localhost:3001', { timeout: 5000 });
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
  socket.emit('queue:add', { youtubeUrlOrId: link, addedBy });
});
socket.on('error:notification', (error) => finish(error.message, 1));
socket.on('connect_error', () => finish('Não foi possível conectar na API', 1));
