import { useState, type FormEvent } from 'react';

interface Props {
  canAdd: boolean;
  onAdd: (link: string) => Promise<boolean>;
}

export function AddTrackForm({ canAdd, onAdd }: Props) {
  const [link, setLink] = useState('');
  const [sending, setSending] = useState(false);
  const canSend = canAdd && !sending && link.trim().length >= 11;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSend) return;

    setSending(true);
    const ok = await onAdd(link.trim());
    // em caso de erro o link fica no campo, para a pessoa corrigir
    if (ok) setLink('');
    setSending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <input
        aria-label="Link do YouTube"
        placeholder="Cole o link do YouTube"
        inputMode="url"
        value={link}
        onChange={(event) => setLink(event.target.value)}
        className="field"
      />
      <button
        type="submit"
        disabled={!canSend}
        className="btn-primary"
      >
        {sending ? 'Adicionando…' : 'Adicionar à fila'}
      </button>
    </form>
  );
}
