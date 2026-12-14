import { createPortal } from 'react-dom';
import {
  ArrowFatUp,
  Backspace,
  ClipboardText,
  X,
} from '@phosphor-icons/react';
import {
  GLOBAL_KEYBOARD_ATTR,
  useGlobalIos16Keyboard,
} from '../../hooks/useGlobalIos16Keyboard';
import { triggerHaptic } from '../../utils/haptic.util';

const QWERTY_1 = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'] as const;
const QWERTY_2 = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'] as const;
const QWERTY_3 = ['z', 'x', 'c', 'v', 'b', 'n', 'm'] as const;

const SYMBOL_1 = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;
const SYMBOL_2 = ['-', '/', ':', ';', '(', ')', '@', '&', '"'] as const;
const SYMBOL_3 = ['.', ',', '?', '!', "'", '_', '+'] as const;

const NUMPAD_1_TO_9 = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

const KEY_CLASS =
  'h-10 rounded-xl bg-white/[0.09] border border-white/10 text-white text-[15px] font-medium flex items-center justify-center active:scale-90 active:bg-emerald-accent/30 transition-transform duration-75 cursor-pointer select-none';

const NUM_KEY_CLASS =
  'h-11 rounded-xl bg-white/[0.09] border border-white/10 text-white text-[19px] font-mono font-semibold flex items-center justify-center active:scale-90 active:bg-emerald-accent/30 transition-transform duration-75 cursor-pointer select-none';

export function GlobalIos16Keyboard() {
  const {
    isEnabled,
    isOpen,
    mode,
    allowDecimal,
    previewValue,
    placeholder,
    isShift,
    isSymbols,
    toggleShift,
    toggleSymbols,
    insertText,
    backspace,
    clearAll,
    pasteFromClipboard,
    closeKeyboard,
  } = useGlobalIos16Keyboard();

  if (!isEnabled || !isOpen || typeof document === 'undefined') {
    return null;
  }

  const row1 = isSymbols ? SYMBOL_1 : QWERTY_1;
  const row2 = isSymbols ? SYMBOL_2 : QWERTY_2;
  const row3 = isSymbols ? SYMBOL_3 : QWERTY_3;

  const pressKey = (char: string) => {
    triggerHaptic(8);
    insertText(char);
  };

  return createPortal(
    <div
      {...{ [GLOBAL_KEYBOARD_ATTR]: 'true' }}
      onPointerDown={(e) => e.preventDefault()}
      aria-label="Bàn phím ảo WalkScan"
      className="fixed inset-x-0 bottom-0 z-[200] bg-[#0b1116]/98 border-t border-emerald-accent/30 backdrop-blur-xl shadow-[0_-12px_40px_rgba(0,0,0,0.7)] px-2 pt-2 pb-[calc(env(safe-area-inset-bottom,0px)+8px)]"
    >
      <div className="max-w-md mx-auto flex flex-col gap-2">
        {/* Thanh xem trước giá trị đang gõ + Dán / Xóa / Xong */}
        <div className="flex items-center gap-1.5 px-1">
          <div className="flex-1 min-w-0 h-9 rounded-xl bg-white/[0.06] border border-white/12 px-2.5 flex items-center overflow-x-auto no-scrollbar">
            {previewValue ? (
              <span className="text-[14px] text-white whitespace-nowrap">
                {previewValue}
              </span>
            ) : (
              <span className="text-[13px] text-white/40 whitespace-nowrap">
                {placeholder}
              </span>
            )}
            <span
              aria-hidden="true"
              className="inline-block w-[2px] h-4 bg-[#10b981] ml-0.5 shrink-0 animate-pulse"
            />
          </div>

          {previewValue && (
            <button
              type="button"
              aria-label="Xóa hết"
              onClick={() => {
                triggerHaptic(10);
                clearAll();
              }}
              className="h-9 w-9 shrink-0 rounded-xl bg-white/8 text-white/75 flex items-center justify-center active:scale-90 cursor-pointer"
            >
              <X className="w-4 h-4" weight="bold" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              void pasteFromClipboard();
            }}
            className="h-9 px-2.5 shrink-0 rounded-xl bg-white/8 text-white/85 text-[12px] font-medium inline-flex items-center gap-1 active:scale-95 cursor-pointer"
          >
            <ClipboardText className="w-3.5 h-3.5" weight="duotone" />
            <span>Dán</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(12);
              closeKeyboard();
            }}
            className="h-9 px-3.5 shrink-0 rounded-xl bg-[#10b981] text-[#052e16] text-[13px] font-bold active:scale-95 cursor-pointer"
          >
            Xong
          </button>
        </div>

        {mode === 'numeric' ? (
          <div className="grid grid-cols-3 gap-1.5 px-0.5">
            {NUMPAD_1_TO_9.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => pressKey(digit)}
                className={NUM_KEY_CLASS}
              >
                {digit}
              </button>
            ))}

            {allowDecimal ? (
              <button
                type="button"
                onClick={() => pressKey('.')}
                className={NUM_KEY_CLASS}
              >
                .
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  clearAll();
                }}
                className="h-11 rounded-xl bg-white/[0.05] border border-white/10 text-white/70 text-[13px] font-semibold flex items-center justify-center active:scale-90 cursor-pointer"
              >
                Xóa hết
              </button>
            )}

            <button
              type="button"
              onClick={() => pressKey('0')}
              className={NUM_KEY_CLASS}
            >
              0
            </button>

            <button
              type="button"
              aria-label="Xóa lùi"
              onClick={() => {
                triggerHaptic(10);
                backspace();
              }}
              className="h-11 rounded-xl bg-white/[0.12] border border-white/15 text-white flex items-center justify-center active:scale-90 active:bg-red-500/30 cursor-pointer"
            >
              <Backspace className="w-5 h-5" weight="bold" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-10 gap-1">
              {row1.map((key) => {
                const label = !isSymbols && isShift ? key.toUpperCase() : key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => pressKey(key)}
                    className={KEY_CLASS}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-9 gap-1 px-2">
              {row2.map((key) => {
                const label = !isSymbols && isShift ? key.toUpperCase() : key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => pressKey(key)}
                    className={KEY_CLASS}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Viết hoa"
                disabled={isSymbols}
                onClick={() => {
                  triggerHaptic(10);
                  toggleShift();
                }}
                className={`h-10 w-11 shrink-0 rounded-xl border flex items-center justify-center active:scale-90 cursor-pointer disabled:opacity-35 ${
                  isShift
                    ? 'bg-emerald-accent/30 border-emerald-accent/60 text-emerald-soft'
                    : 'bg-white/[0.12] border-white/15 text-white/85'
                }`}
              >
                <ArrowFatUp
                  className="w-4 h-4"
                  weight={isShift ? 'fill' : 'bold'}
                />
              </button>

              <div className="grid grid-cols-7 gap-1 flex-1">
                {row3.map((key) => {
                  const label = !isSymbols && isShift ? key.toUpperCase() : key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => pressKey(key)}
                      className={KEY_CLASS}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Xóa lùi"
                onClick={() => {
                  triggerHaptic(10);
                  backspace();
                }}
                className="h-10 w-11 shrink-0 rounded-xl bg-white/[0.12] border border-white/15 text-white flex items-center justify-center active:scale-90 active:bg-red-500/30 cursor-pointer"
              >
                <Backspace className="w-5 h-5" weight="bold" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  toggleSymbols();
                }}
                className="h-10 w-14 shrink-0 rounded-xl bg-white/[0.12] border border-white/15 text-white/90 text-[13px] font-semibold flex items-center justify-center active:scale-95 cursor-pointer"
              >
                {isSymbols ? 'ABC' : '123'}
              </button>

              <button
                type="button"
                onClick={() => pressKey(' ')}
                className="h-10 flex-1 rounded-xl bg-white/[0.08] border border-white/10 text-white/75 text-[13px] font-medium flex items-center justify-center active:scale-95 active:bg-emerald-accent/25 cursor-pointer"
              >
                Khoảng trắng
              </button>

              <button
                type="button"
                onClick={() => pressKey('.')}
                className="h-10 w-11 shrink-0 rounded-xl bg-white/[0.09] border border-white/10 text-white text-[16px] font-bold flex items-center justify-center active:scale-90 cursor-pointer"
              >
                .
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
