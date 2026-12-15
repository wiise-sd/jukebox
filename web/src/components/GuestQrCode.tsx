import { QRCodeSVG } from 'qrcode.react';

export function GuestQrCode() {
  const url = `${window.location.origin}/`;
  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

  return (
    <figure className="panel flex flex-col items-center gap-3 p-4 text-center">
      <p className="section-title">Peça sua música</p>
      <QRCodeSVG value={url} size={150} marginSize={2} className="h-auto max-w-full rounded-xl" />
      <figcaption className="text-sm break-all text-muted">{url}</figcaption>
      {isLocal && (
        <p className="max-w-60 text-sm text-amber-400">
          Celulares não acessam “localhost”. Abra esta tela pelo endereço IP do computador.
        </p>
      )}
    </figure>
  );
}
