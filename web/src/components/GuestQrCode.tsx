import { QRCodeSVG } from 'qrcode.react';

export function GuestQrCode() {
  const url = `${window.location.origin}/`;
  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

  return (
    <figure className="flex flex-col items-center gap-2">
      <QRCodeSVG value={url} size={180} marginSize={2} />
      <figcaption className="text-sm text-neutral-400">{url}</figcaption>
      {isLocal && (
        <p className="max-w-60 text-center text-sm text-amber-400">
          Celulares não acessam “localhost”. Abra esta tela pelo endereço IP do computador.
        </p>
      )}
    </figure>
  );
}
