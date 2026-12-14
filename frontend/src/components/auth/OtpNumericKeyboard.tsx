import { Backspace } from '@phosphor-icons/react';
import { triggerHaptic } from '../../utils/haptic.util';

const DIGITS_1_TO_9 = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

interface OtpNumericKeyboardProps {
  disabled?: boolean;
  onDigitPress: (digit: string) => void;
  onBackspace: () => void;
  onClearAll: () => void;
}

const DIGIT_KEY_CLASS =
  'h-12 rounded-2xl bg-white/[0.08] border border-white/10 text-white text-[20px] font-mono font-semibold flex items-center justify-center active:scale-90 active:bg-emerald-accent/30 active:border-emerald-accent/50 transition-transform duration-75 disabled:opacity-45 cursor-pointer select-none';

export function OtpNumericKeyboard({
  disabled = false,
  onDigitPress,
  onBackspace,
  onClearAll,
}: OtpNumericKeyboardProps) {
  return (
    <div
      aria-label="Bàn phím số nhập OTP"
      className="w-full rounded-[20px] bg-[#0d151c]/95 border border-white/10 p-2.5 grid grid-cols-3 gap-2 shadow-inner"
    >
      {DIGITS_1_TO_9.map((digit) => (
        <button
          key={digit}
          type="button"
          disabled={disabled}
          onClick={() => {
            triggerHaptic(8);
            onDigitPress(digit);
          }}
          className={DIGIT_KEY_CLASS}
        >
          {digit}
        </button>
      ))}

      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          triggerHaptic(10);
          onClearAll();
        }}
        className="h-12 rounded-2xl bg-white/[0.05] border border-white/10 text-white/75 text-[13px] font-semibold flex items-center justify-center active:scale-90 active:bg-red-500/25 transition-transform duration-75 disabled:opacity-45 cursor-pointer select-none"
      >
        Xóa hết
      </button>

      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          triggerHaptic(8);
          onDigitPress('0');
        }}
        className={DIGIT_KEY_CLASS}
      >
        0
      </button>

      <button
        type="button"
        aria-label="Xóa lùi"
        disabled={disabled}
        onClick={() => {
          triggerHaptic(10);
          onBackspace();
        }}
        className="h-12 rounded-2xl bg-white/[0.1] border border-white/15 text-white/90 flex items-center justify-center active:scale-90 active:bg-red-500/30 transition-transform duration-75 disabled:opacity-45 cursor-pointer select-none"
      >
        <Backspace className="w-5 h-5" weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}
