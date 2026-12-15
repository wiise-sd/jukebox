const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

/**
 * Endereço da tela do convidado, para o QR Code.
 * "localhost" no celular é o próprio celular, então é trocado pelo IP da rede.
 */
export function guestUrl(
  { protocol, hostname, port }: Pick<Location, 'protocol' | 'hostname' | 'port'>,
  lanIp: string,
): string {
  const host = LOCAL_HOSTS.includes(hostname) && lanIp ? lanIp : hostname;
  return `${protocol}//${host}${port ? `:${port}` : ''}/`;
}
