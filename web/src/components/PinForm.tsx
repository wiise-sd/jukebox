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
    <form onSubmit={handleSubmit} className="panel mx-auto mt-[12vh] flex w-full max-w-sm flex-col gap-4 p-6">
      <label htmlFor="pin" className="section-title text-center">
        PIN do host
      </label>
      <input
        id="pin"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        value={pin}
        onChange={(event) => setPin(event.target.value)}
        className="field text-center font-display tracking-[0.5em]"
      />
      <button
        type="submit"
        disabled={sending || pin.length < 4}
        className="btn-primary"
      >
        {sending ? 'Entrando…' : 'Entrar'}
      </button>
      {error && (
        <p role="alert" className="text-center text-sm text-beat">
          {error}
        </p>
      )}
    </form>
  );
}
