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

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  // só em desenvolvimento: no build, o IP da máquina que compila não serve para nada
  define: { __LAN_IP__: JSON.stringify(command === 'serve' ? findLanIp() : '') },
  server: {
    host: true, // acesso pelo celular na rede local
    proxy: {
      '/api': { target: 'http://localhost:3001', rewrite: (path) => path.replace(/^\/api/, '') },
      '/socket.io': { target: 'http://localhost:3001', ws: true },
    },
  },
}));
