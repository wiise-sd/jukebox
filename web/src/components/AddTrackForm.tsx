import { useState, type FormEvent } from 'react';

const NAME_KEY = 'jukebox:nickname';

export function AddTrackForm({ onAdd }: { onAdd: (link: string, name: string) => Promise<boolean> }) {
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
  const [link, setLink] = useState('');
  const [sending, setSending] = useState(false);
  const [added, setAdded] = useState(false);
  const canSend = !sending && name.trim().length >= 2 && link.trim().length >= 11;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSend) return;

    setSending(true);
    setAdded(false);
    localStorage.setItem(NAME_KEY, name.trim());
    const ok = await onAdd(link.trim(), name.trim());
    // em caso de erro o link fica no campo, para a pessoa corrigir
    if (ok) setLink('');
    setAdded(ok);
    setSending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <input
        aria-label="Seu nome"
        placeholder="Seu nome"
        autoComplete="nickname"
        maxLength={40}
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="field"
      />
      <input
        aria-label="Link do YouTube"
        placeholder="Cole o link do YouTube"
        inputMode="url"
        value={link}
        onChange={(event) => {
          setLink(event.target.value);
          setAdded(false);
        }}
        className="field"
      />
      <button
        type="submit"
        disabled={!canSend}
        className="btn-primary"
      >
        {sending ? 'Adicionando…' : 'Adicionar à fila'}
      </button>
      {added && (
        <p role="status" className="text-sm text-emerald-400">
          Música adicionada!
        </p>
      )}
    </form>
  );
}
