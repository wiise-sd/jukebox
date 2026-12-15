import { useState } from 'react';

interface Props {
  votes: number;
  needed: number;
  disabled: boolean;
  onVote: () => Promise<boolean>;
}

export function SkipVoteButton({ votes, needed, disabled, onVote }: Props) {
  const [voted, setVoted] = useState(false);
  const [sending, setSending] = useState(false);
  // placar zerado quer dizer que o servidor não tem o voto (a API reiniciou)
  const counted = voted && votes > 0;
  const score = `${votes} de ${needed}`;

  async function handleClick() {
    setSending(true);
    if (await onVote()) setVoted(true);
    setSending(false);
  }

  // continua clicável depois do voto: se gente saiu, a maioria pode ter diminuído,
  // e a música só é pulada quando chega um voto
  let label = `Pular essa (${score})`;
  if (counted) label = votes >= needed ? `Tocar para pular (${score})` : `Você votou (${score})`;

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || sending}
      aria-pressed={counted}
      className={`btn-ghost mt-3 disabled:opacity-40 ${counted ? 'border-neon text-neon' : ''}`}
    >
      {label}
    </button>
  );
}
