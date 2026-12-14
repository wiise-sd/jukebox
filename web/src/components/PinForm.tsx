import { useState, type FormEvent } from 'react';

export function PinForm({ onSubmit }: { onSubmit: (pin: string) => Promise<void> }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); // sem isso o navegador recarrega a página
    setError('');
    setSending(true);
    try {
      await onSubmit(pin);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro inesperado');
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex max-w-xs flex-col gap-3">
      <label htmlFor="pin">PIN do host</label>
      <input
        id="pin"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        value={pin}
        onChange={(event) => setPin(event.target.value)}
        className="rounded bg-neutral-800 p-3 text-lg"
      />
      <button
        type="submit"
        disabled={sending || pin.length < 4}
        className="rounded bg-emerald-600 p-3 font-bold disabled:opacity-50"
      >
        {sending ? 'Entrando…' : 'Entrar'}
      </button>
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
