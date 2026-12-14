import { Backspace } from '@phosphor-icons/react';
import { triggerHaptic } from '../../utils/haptic.util';

const NUMBER_ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;
const QWERTY_ROW_1 = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'] as const;
const QWERTY_ROW_2 = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'] as const;
const QWERTY_ROW_3 = ['z', 'x', 'c', 'v', 'b', 'n', 'm'] as const;
const SYMBOL_KEYS = ['.', '_', '-', '@'] as const;

interface EmailOnScreenKeyboardProps {
  disabled?: boolean;
  onKeyPress: (char: string) => void;
  onGmailShortcut: () => void;
  onBackspace: () => void;
}

const KEY_BASE_CLASS =
  'h-10 rounded-xl bg-white/[0.08] border border-white/10 text-white text-[15px] font-medium flex items-center justify-center active:scale-90 active:bg-emerald-accent/30 active:border-emerald-accent/50 transition-transform duration-75 disabled:opacity-45 cursor-pointer select-none';

export function EmailOnScreenKeyboard({
  disabled = false,
  onKeyPress,
  onGmailShortcut,
  onBackspace,
}: EmailOnScreenKeyboardProps) {
  const press = (char: string) => {
    triggerHaptic(8);
    onKeyPress(char);
  };

  return (
    <div
      aria-label="Bàn phím nhập Email"
      className="w-full rounded-[20px] bg-[#0d151c]/95 border border-white/10 p-2 flex flex-col gap-1.5 shadow-inner"
    >
      <div className="grid grid-cols-10 gap-1">
        {NUMBER_ROW.map((key) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => press(key)}
            className={`${KEY_BASE_CLASS} font-mono text-[14px]`}
          >
            {key}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-10 gap-1">
        {QWERTY_ROW_1.map((key) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => press(key)}
            className={KEY_BASE_CLASS}
          >
            {key}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-9 gap-1 px-2">
        {QWERTY_ROW_2.map((key) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => press(key)}
            className={KEY_BASE_CLASS}
          >
            {key}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1 px-1">
        <div className="grid grid-cols-7 gap-1 flex-1">
          {QWERTY_ROW_3.map((key) => (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => press(key)}
              className={KEY_BASE_CLASS}
            >
              {key}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Xóa lùi"
          disabled={disabled}
          onClick={() => {
            triggerHaptic(10);
            onBackspace();
          }}
          className="h-10 w-12 shrink-0 rounded-xl bg-white/[0.12] border border-white/15 text-white/90 flex items-center justify-center active:scale-90 active:bg-red-500/30 transition-transform duration-75 disabled:opacity-45 cursor-pointer select-none"
        >
          <Backspace className="w-5 h-5" weight="bold" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center gap-1 pt-0.5">
        {SYMBOL_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => press(key)}
            className={`${KEY_BASE_CLASS} w-10 shrink-0 font-mono text-[15px]`}
          >
            {key}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            triggerHaptic(12);
            onGmailShortcut();
          }}
          className="h-10 flex-1 rounded-xl bg-emerald-accent/20 border border-emerald-accent/45 text-emerald-soft text-[13.5px] font-semibold flex items-center justify-center active:scale-95 active:bg-emerald-accent/35 transition-transform duration-75 disabled:opacity-45 cursor-pointer select-none"
        >
          @gmail.com
        </button>
      </div>
    </div>
  );
}
