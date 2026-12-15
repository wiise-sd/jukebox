import { useId } from 'react';

export const PIN_LENGTH = 4;

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  autoComplete: 'current-password' | 'new-password';
}

/**
 * Quatro quadradinhos desenhados sobre um único campo invisível: assim o teclado,
 * o colar e o preenchimento automático continuam funcionando.
 */
export function PinInput({ label, value, onChange, visible, autoComplete }: Props) {
  const id = useId();

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="group relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          inputMode="numeric"
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))}
          className="absolute inset-0 size-full cursor-text text-base opacity-0"
        />
        <div aria-hidden="true" className="pointer-events-none grid grid-cols-4 gap-3">
          {Array.from({ length: PIN_LENGTH }, (_, index) => (
            <span
              key={index}
              className={`grid h-14 place-items-center rounded-xl border bg-base/70 font-display ${visible ? 'text-xl' : 'text-3xl'} ${
                value[index] ? 'border-pulse' : 'border-white/12'
              } ${
                // destaca o quadradinho que vai receber o próximo número
                index === Math.min(value.length, PIN_LENGTH - 1)
                  ? 'group-focus-within:border-neon group-focus-within:shadow-[0_0_12px] group-focus-within:shadow-neon/40'
                  : ''
              }`}
            >
              {value[index] && (visible ? value[index] : '•')}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
