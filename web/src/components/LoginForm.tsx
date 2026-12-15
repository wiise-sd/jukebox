import { useState, type FormEvent } from 'react';

// nome digitado antes de existir login: serve de sugestão de apelido
const OLD_NAME_KEY = 'jukebox:nickname';

export function LoginForm({ onSubmit }: { onSubmit: (nickname: string, pin: string) => Promise<void> }) {
  const [nickname, setNickname] = useState(() => localStorage.getItem(OLD_NAME_KEY) ?? '');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  // mesmas regras do contrato; quem valida de verdade é a API
  const canSend = !sending && nickname.trim().length >= 2 && /^\d{4,8}$/.test(pin);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSend) return;

    setError('');
    setSending(true);
    try {
      await onSubmit(nickname.trim(), pin);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro inesperado');
      setSending(false); // deu certo: o formulário sai da tela
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <input
        aria-label="Apelido"
        placeholder="Apelido"
        autoComplete="username"
        maxLength={40}
        value={nickname}
        onChange={(event) => setNickname(event.target.value)}
        className="field"
      />
      <input
        aria-label="PIN"
        placeholder="PIN (4 a 8 números)"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        maxLength={8}
        value={pin}
        onChange={(event) => setPin(event.target.value)}
        className="field"
      />
      <button type="submit" disabled={!canSend} className="btn-primary">
        {sending ? 'Entrando…' : 'Entrar'}
      </button>
      <p className="text-xs text-muted">
        Primeira vez? Escolha um PIN e a conta é criada na hora. Não use senha de banco nem do
        celular.
      </p>
      {error && (
        <p role="alert" className="text-sm text-beat">
          {error}
        </p>
      )}
    </form>
  );
}
