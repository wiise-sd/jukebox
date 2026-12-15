import { networkInterfaces } from 'node:os';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// pontes e adaptadores virtuais (Docker, VPN) não são alcançáveis pelo celular
const VIRTUAL = /^(docker|br-|veth|virbr|tun|tailscale)/;

/** IPv4 deste computador na rede local, ou "" se não houver. */
function findLanIp(): string {
  for (const [name, addresses] of Object.entries(networkInterfaces())) {
    if (VIRTUAL.test(name)) continue;
    const found = addresses?.find((item) => item.family === 'IPv4' && !item.internal);
    if (found) return found.address;
  }
  return '';
}

// no container o IP da rede local não é visível: LAN_IP (do host) tem prioridade
const LAN_IP = process.env.LAN_IP || findLanIp();
// no Docker de desenvolvimento a API é outro container (ex.: http://api:3001)
const API_URL = process.env.API_URL ?? 'http://localhost:3001';

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  // só em desenvolvimento: no build, o IP da máquina que compila não serve para nada
  define: { __LAN_IP__: JSON.stringify(command === 'serve' ? LAN_IP : '') },
  server: {
    host: true, // acesso pelo celular na rede local
    proxy: {
      '/api': { target: API_URL, rewrite: (path) => path.replace(/^\/api/, '') },
      '/socket.io': { target: API_URL, ws: true },
    },
  },
}));
