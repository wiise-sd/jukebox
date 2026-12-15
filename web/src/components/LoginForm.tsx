import { AVATARS } from '@pula-essa/shared/avatars';
import { useState, type FormEvent } from 'react';
import { PIN_LENGTH, PinInput } from './PinInput';

// nome digitado antes de existir login: serve de sugestão de apelido
const OLD_NAME_KEY = 'jukebox:nickname';

type Avatar = (typeof AVATARS)[number];

interface Props {
  onLogin: (nickname: string, pin: string) => Promise<void>;
  onRegister: (nickname: string, pin: string, avatar: Avatar) => Promise<void>;
}

export function LoginForm({ onLogin, onRegister }: Props) {
  const [creating, setCreating] = useState(false);
  const [nickname, setNickname] = useState(() => localStorage.getItem(OLD_NAME_KEY) ?? '');
  const [pin, setPin] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [avatar, setAvatar] = useState<Avatar>(AVATARS[0]);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  // o que ainda falta, para a pessoa saber por que o botão está apagado
  let missing = '';
  if (nickname.trim().length < 2) missing = 'Digite um apelido com pelo menos 2 letras.';
  else if (pin.length < PIN_LENGTH) missing = `O PIN precisa de ${PIN_LENGTH} números.`;
  else if (creating && confirmation.length < PIN_LENGTH) missing = 'Repita o PIN para confirmar.';
  else if (creating && confirmation !== pin) missing = 'Os PINs não são iguais.';

  function choose(create: boolean) {
    setCreating(create);
    setPin('');
    setConfirmation('');
    setError('');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (missing || sending) return;

    setError('');
    setSending(true);
    try {
      if (creating) await onRegister(nickname.trim(), pin, avatar);
      else await onLogin(nickname.trim(), pin);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro inesperado');
      setSending(false); // deu certo: o formulário sai da tela
    }
  }

  let action = creating ? 'Criar conta' : 'Entrar';
  if (sending) action = creating ? 'Criando…' : 'Entrando…';

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div role="group" aria-label="Tipo de acesso" className="grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1">
        {[false, true].map((create) => (
          <button
            key={String(create)}
            type="button"
            aria-pressed={creating === create}
            disabled={sending}
            onClick={() => choose(create)}
            className={`min-h-11 rounded-lg text-sm font-bold transition ${
              creating === create ? 'bg-pulse/30 text-white' : 'text-muted hover:text-white'
            }`}
          >
            {create ? 'Criar conta' : 'Entrar'}
          </button>
        ))}
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Apelido</span>
        <span className="relative">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3.5 size-5 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </svg>
          <input
            autoComplete="username"
            maxLength={40}
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            className="field pl-11"
          />
        </span>
      </label>

      <PinInput
        label={creating ? 'Escolha um PIN' : 'PIN'}
        value={pin}
        onChange={setPin}
        visible={visible}
        autoComplete={creating ? 'new-password' : 'current-password'}
      />
      {creating && (
        <PinInput
          label="Repita o PIN"
          value={confirmation}
          onChange={setConfirmation}
          visible={visible}
          autoComplete="new-password"
        />
      )}
      <button
        type="button"
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
        className="-mt-2 self-end py-1 text-sm text-neon"
      >
        {visible ? 'Ocultar PIN' : 'Mostrar PIN'}
      </button>

      {creating && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Seu emoji na fila</legend>
          <div className="grid grid-cols-6 gap-2">
            {AVATARS.map((option) => (
              <label key={option} className="cursor-pointer">
                <input
                  type="radio"
                  name="avatar"
                  value={option}
                  checked={avatar === option}
                  onChange={() => setAvatar(option)}
                  className="peer sr-only"
                />
                <span className="grid aspect-square place-items-center rounded-xl border border-white/10 text-2xl peer-checked:border-neon peer-checked:bg-neon/15 peer-focus-visible:outline-2 peer-focus-visible:outline-neon">
                  {option}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <button type="submit" disabled={!!missing || sending} className="btn-primary">
        {action}
      </button>
      {error ? (
        <p role="alert" className="text-center text-sm text-beat">
          {error}
        </p>
      ) : (
        <p className="text-center text-sm text-muted">{missing}</p>
      )}
      {creating && (
        <p className="text-center text-xs text-muted">
          Não use o PIN do banco nem do celular. Não há como recuperar.
        </p>
      )}
    </form>
  );
}
