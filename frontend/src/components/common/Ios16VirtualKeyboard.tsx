import { memo, useCallback, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowFatUp, Backspace } from '@phosphor-icons/react';
import {
  GLOBAL_KEYBOARD_ATTR,
  useGlobalIos16Keyboard,
} from '../../hooks/useGlobalIos16Keyboard';
import type { InputContextKind } from '../../utils/nativeInput';

const QWERTY_1 = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'] as const;
const QWERTY_2 = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'] as const;
const QWERTY_3 = ['z', 'x', 'c', 'v', 'b', 'n', 'm'] as const;

const SYMBOL_1 = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;
const SYMBOL_2 = ['-', '/', ':', ';', '(', ')', '@', '&', '"'] as const;
const SYMBOL_3 = ['.', ',', '?', '!', "'", '_', '+'] as const;

const NUMPAD_1_TO_9 = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

const SUGGESTIONS_BY_CONTEXT: Record<InputContextKind, ReadonlyArray<string>> =
  {
    team: ['Chạy bộ', '50km', 'Tuần này', 'Team'],
    email: ['@gmail.com', '.com', '_', '-'],
    numeric: ['10', '30', '50', '3000'],
    general: ['Chạy bộ', 'Cố lên!', 'Tuần này', 'Giữ chuỗi'],
  };

const SHELL_STYLE = {
  touchAction: 'manipulation',
  WebkitUserSelect: 'none',
  userSelect: 'none',
  WebkitTapHighlightColor: 'transparent',
} as const;

interface CharKeyProps {
  id: string;
  label: string;
  isActive: boolean;
  onPressStart: (id: string, value: string) => void;
  onPressEnd: () => void;
  className?: string;
}

const CharKey = memo(function CharKey({
  id,
  label,
  isActive,
  onPressStart,
  onPressEnd,
  className = 'h-[42px]',
}: CharKeyProps) {
  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onPressStart(id, label);
  };

  const handlePointerEnd = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onPressEnd();
  };

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className={`relative ${className} rounded-[5px] shadow-[0_1px_0_rgba(0,0,0,0.6)] text-white text-[20px] font-normal flex items-center justify-center cursor-pointer ${
        isActive ? 'bg-[#636366]' : 'bg-[#48484a]'
      }`}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-[52px] left-1/2 -translate-x-1/2 min-w-[44px] h-[50px] px-2 rounded-[8px] bg-[#636366] shadow-[0_4px_14px_rgba(0,0,0,0.55)] flex items-center justify-center text-[28px] font-normal text-white z-30"
        >
          {label}
        </span>
      )}
      <span>{label}</span>
    </button>
  );
});

const FUNC_KEY_CLASS =
  'h-[42px] rounded-[5px] bg-[#2c2c2e] active:bg-[#636366] shadow-[0_1px_0_rgba(0,0,0,0.6)] text-white text-[15px] font-medium flex items-center justify-center cursor-pointer';

export const Ios16VirtualKeyboard = memo(function Ios16VirtualKeyboard() {
  const {
    isEnabled,
    isOpen,
    mode,
    contextKind,
    allowDecimal,
    isShift,
    isSymbols,
    toggleShift,
    toggleSymbols,
    insertChar,
    insertSuggestion,
    startBackspaceHold,
    stopBackspaceHold,
    closeKeyboard,
  } = useGlobalIos16Keyboard();

  const [activeKeyId, setActiveKeyId] = useState<string | null>(null);

  const handleCharPressStart = useCallback(
    (id: string, value: string) => {
      setActiveKeyId(id);
      insertChar(value);
    },
    [insertChar]
  );

  const handleCharPressEnd = useCallback(() => {
    setActiveKeyId(null);
  }, []);

  if (!isEnabled || !isOpen || typeof document === 'undefined') {
    return null;
  }

  const row1 = isSymbols ? SYMBOL_1 : QWERTY_1;
  const row2 = isSymbols ? SYMBOL_2 : QWERTY_2;
  const row3 = isSymbols ? SYMBOL_3 : QWERTY_3;
  const suggestions = SUGGESTIONS_BY_CONTEXT[contextKind];

  return createPortal(
    <div
      {...{ [GLOBAL_KEYBOARD_ATTR]: 'true' }}
      style={SHELL_STYLE}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      aria-label="Bàn phím iOS WalkScan"
      className="fixed inset-x-0 bottom-0 z-[200] bg-[#1c1c1e]/95 backdrop-blur-xl border-t border-white/10 shadow-[0_-10px_32px_rgba(0,0,0,0.65)] pb-[calc(env(safe-area-inset-bottom,0px)+6px)]"
    >
      {/* Accessory Bar: Gợi ý gõ nhanh thông minh */}
      <div className="max-w-md mx-auto h-10 px-2 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {suggestions.map((chip) => (
          <button
            key={chip}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              insertSuggestion(chip);
            }}
            className="h-7 px-3 shrink-0 rounded-md bg-[#2c2c2e] active:bg-[#636366] text-[13px] font-medium text-white/90 flex items-center justify-center cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Bộ phím 4 hàng chuẩn chiều cao ~216px */}
      <div className="max-w-md mx-auto px-1.5 pt-2 pb-1">
        {mode === 'numeric' ? (
          <div className="grid grid-cols-3 gap-1.5">
            {NUMPAD_1_TO_9.map((digit) => (
              <CharKey
                key={digit}
                id={`num-${digit}`}
                label={digit}
                isActive={activeKeyId === `num-${digit}`}
                onPressStart={handleCharPressStart}
                onPressEnd={handleCharPressEnd}
                className="h-[46px]"
              />
            ))}

            {allowDecimal ? (
              <CharKey
                id="num-dot"
                label="."
                isActive={activeKeyId === 'num-dot'}
                onPressStart={handleCharPressStart}
                onPressEnd={handleCharPressEnd}
                className="h-[46px]"
              />
            ) : (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  closeKeyboard();
                }}
                className="h-[46px] rounded-[5px] bg-[#10b981] active:opacity-85 shadow-[0_1px_0_rgba(0,0,0,0.6)] text-[#052e16] text-[15px] font-bold flex items-center justify-center cursor-pointer"
              >
                Xong
              </button>
            )}

            <CharKey
              id="num-0"
              label="0"
              isActive={activeKeyId === 'num-0'}
              onPressStart={handleCharPressStart}
              onPressEnd={handleCharPressEnd}
              className="h-[46px]"
            />

            <div className="flex gap-1.5">
              <button
                type="button"
                aria-label="Xóa lùi"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  startBackspaceHold();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  stopBackspaceHold();
                }}
                onPointerLeave={stopBackspaceHold}
                onPointerCancel={stopBackspaceHold}
                className="flex-1 h-[46px] rounded-[5px] bg-[#2c2c2e] active:bg-[#636366] shadow-[0_1px_0_rgba(0,0,0,0.6)] text-white flex items-center justify-center cursor-pointer"
              >
                <Backspace className="w-5 h-5" weight="bold" />
              </button>

              {allowDecimal && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    closeKeyboard();
                  }}
                  className="px-3 h-[46px] rounded-[5px] bg-[#10b981] active:opacity-85 shadow-[0_1px_0_rgba(0,0,0,0.6)] text-[#052e16] text-[14px] font-bold flex items-center justify-center cursor-pointer"
                >
                  Xong
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-[10px]">
            <div className="grid grid-cols-10 gap-[5px]">
              {row1.map((key) => {
                const label = !isSymbols && isShift ? key.toUpperCase() : key;
                const keyId = `r1-${key}`;
                return (
                  <CharKey
                    key={keyId}
                    id={keyId}
                    label={label}
                    isActive={activeKeyId === keyId}
                    onPressStart={handleCharPressStart}
                    onPressEnd={handleCharPressEnd}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-9 gap-[5px] px-3">
              {row2.map((key) => {
                const label = !isSymbols && isShift ? key.toUpperCase() : key;
                const keyId = `r2-${key}`;
                return (
                  <CharKey
                    key={keyId}
                    id={keyId}
                    label={label}
                    isActive={activeKeyId === keyId}
                    onPressStart={handleCharPressStart}
                    onPressEnd={handleCharPressEnd}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-[6px]">
              <button
                type="button"
                aria-label="Viết hoa"
                disabled={isSymbols}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isSymbols) {
                    toggleShift();
                  }
                }}
                className={`w-[42px] shrink-0 h-[42px] rounded-[5px] shadow-[0_1px_0_rgba(0,0,0,0.6)] flex items-center justify-center cursor-pointer disabled:opacity-35 ${
                  isShift
                    ? 'bg-white text-[#1c1c1e]'
                    : 'bg-[#2c2c2e] text-white active:bg-[#636366]'
                }`}
              >
                <ArrowFatUp
                  className="w-5 h-5"
                  weight={isShift ? 'fill' : 'regular'}
                />
              </button>

              <div className="grid grid-cols-7 gap-[5px] flex-1">
                {row3.map((key) => {
                  const label = !isSymbols && isShift ? key.toUpperCase() : key;
                  const keyId = `r3-${key}`;
                  return (
                    <CharKey
                      key={keyId}
                      id={keyId}
                      label={label}
                      isActive={activeKeyId === keyId}
                      onPressStart={handleCharPressStart}
                      onPressEnd={handleCharPressEnd}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Xóa lùi"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  startBackspaceHold();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  stopBackspaceHold();
                }}
                onPointerLeave={stopBackspaceHold}
                onPointerCancel={stopBackspaceHold}
                className="w-[42px] shrink-0 h-[42px] rounded-[5px] bg-[#2c2c2e] active:bg-[#636366] shadow-[0_1px_0_rgba(0,0,0,0.6)] text-white flex items-center justify-center cursor-pointer"
              >
                <Backspace className="w-5 h-5" weight="regular" />
              </button>
            </div>

            <div className="flex items-center gap-[6px]">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleSymbols();
                }}
                className={`${FUNC_KEY_CLASS} w-[68px] shrink-0`}
              >
                {isSymbols ? 'ABC' : '123'}
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  insertChar(' ');
                }}
                className={`${FUNC_KEY_CLASS} flex-1 text-[14px] text-white/90`}
              >
                Dấu cách
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  closeKeyboard();
                }}
                className="w-[82px] shrink-0 h-[42px] rounded-[5px] bg-[#10b981] active:opacity-85 shadow-[0_1px_0_rgba(0,0,0,0.6)] text-[#052e16] text-[15px] font-bold flex items-center justify-center cursor-pointer"
              >
                Xong
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
});
