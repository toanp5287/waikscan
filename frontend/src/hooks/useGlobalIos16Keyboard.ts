import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  allowsDecimalInput,
  getInputContextKind,
  getVirtualKeyboardMode,
  isEditableTextElement,
  setReactInputValue,
  shouldAutoCapitalize,
  type EditableElement,
  type InputContextKind,
  type VirtualKeyboardMode,
} from '../utils/nativeInput';
import { isIos16Standalone } from '../utils/pwa';

export const GLOBAL_KEYBOARD_ATTR = 'data-global-ios16-keyboard';

const BACKSPACE_HOLD_DELAY_MS = 400;
const BACKSPACE_REPEAT_INTERVAL_MS = 55;

export interface UseGlobalIos16KeyboardResult {
  isEnabled: boolean;
  isOpen: boolean;
  mode: VirtualKeyboardMode;
  contextKind: InputContextKind;
  allowDecimal: boolean;
  isShift: boolean;
  isSymbols: boolean;
  toggleShift: () => void;
  toggleSymbols: () => void;
  insertChar: (char: string) => void;
  insertSuggestion: (text: string) => void;
  startBackspaceHold: () => void;
  stopBackspaceHold: () => void;
  closeKeyboard: () => void;
}

export function useGlobalIos16Keyboard(): UseGlobalIos16KeyboardResult {
  const isEnabled = isIos16Standalone();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<VirtualKeyboardMode>('text');
  const [contextKind, setContextKind] = useState<InputContextKind>('general');
  const [allowDecimal, setAllowDecimal] = useState(false);
  const [isShift, setIsShift] = useState(false);
  const [isSymbols, setIsSymbols] = useState(false);

  const activeElRef = useRef<EditableElement | null>(null);
  const previousInputModeRef = useRef<string | null>(null);
  const contextKindRef = useRef<InputContextKind>('general');
  const modeRef = useRef<VirtualKeyboardMode>('text');
  const allowDecimalRef = useRef<boolean>(false);
  const isShiftRef = useRef<boolean>(false);

  const backspaceTimeoutRef = useRef<number | null>(null);
  const backspaceIntervalRef = useRef<number | null>(null);

  const stopBackspaceHold = useCallback(() => {
    if (backspaceTimeoutRef.current !== null) {
      window.clearTimeout(backspaceTimeoutRef.current);
      backspaceTimeoutRef.current = null;
    }
    if (backspaceIntervalRef.current !== null) {
      window.clearInterval(backspaceIntervalRef.current);
      backspaceIntervalRef.current = null;
    }
  }, []);

  const syncShiftState = useCallback((nextShift: boolean) => {
    if (isShiftRef.current !== nextShift) {
      isShiftRef.current = nextShift;
      setIsShift(nextShift);
    }
  }, []);

  const restorePreviousInputMode = useCallback(() => {
    const el = activeElRef.current;
    if (!el) return;
    if (previousInputModeRef.current === null) {
      el.removeAttribute('inputmode');
    } else {
      el.setAttribute('inputmode', previousInputModeRef.current);
    }
    previousInputModeRef.current = null;
  }, []);

  const closeKeyboard = useCallback(() => {
    stopBackspaceHold();
    restorePreviousInputMode();
    const el = activeElRef.current;
    activeElRef.current = null;
    if (el) {
      el.blur();
    }
    setIsOpen(false);
    syncShiftState(false);
    setIsSymbols(false);
  }, [restorePreviousInputMode, stopBackspaceHold, syncShiftState]);

  const activateForElement = useCallback(
    (el: EditableElement) => {
      if (activeElRef.current && activeElRef.current !== el) {
        restorePreviousInputMode();
      }

      const nextMode = getVirtualKeyboardMode(el);
      const nextContext = getInputContextKind(el);
      const nextDecimal = allowsDecimalInput(el);

      if (activeElRef.current !== el) {
        previousInputModeRef.current = el.getAttribute('inputmode');
        el.setAttribute('inputmode', 'none');
      }

      activeElRef.current = el;
      modeRef.current = nextMode;
      contextKindRef.current = nextContext;
      allowDecimalRef.current = nextDecimal;

      setMode(nextMode);
      setContextKind(nextContext);
      setAllowDecimal(nextDecimal);
      setIsSymbols(false);
      syncShiftState(shouldAutoCapitalize(el.value, nextContext));
      setIsOpen(true);

      window.setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    },
    [restorePreviousInputMode, syncShiftState]
  );

  useEffect(() => {
    if (isOpen) {
      closeKeyboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      stopBackspaceHold();
    };
  }, [stopBackspaceHold]);

  useEffect(() => {
    if (!isEnabled || !isOpen) {
      return;
    }
    const prevPadding = document.body.style.paddingBottom;
    document.body.style.paddingBottom = '276px';
    return () => {
      document.body.style.paddingBottom = prevPadding;
    };
  }, [isEnabled, isOpen]);

  useEffect(() => {
    if (!isEnabled) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(`[${GLOBAL_KEYBOARD_ATTR}="true"]`)
      ) {
        return;
      }

      if (isEditableTextElement(target)) {
        activateForElement(target);
        return;
      }

      if (activeElRef.current) {
        closeKeyboard();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (isEditableTextElement(event.target)) {
        activateForElement(event.target);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('focusin', handleFocusIn, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('focusin', handleFocusIn, true);
    };
  }, [activateForElement, closeKeyboard, isEnabled]);

  const applyValue = useCallback(
    (nextValue: string) => {
      const el = activeElRef.current;
      if (!el || !el.isConnected) {
        closeKeyboard();
        return;
      }
      setReactInputValue(el, nextValue);
      syncShiftState(shouldAutoCapitalize(el.value, contextKindRef.current));
    },
    [closeKeyboard, syncShiftState]
  );

  const insertChar = useCallback(
    (rawChar: string) => {
      const el = activeElRef.current;
      if (!el) return;

      const current = el.value;
      if (modeRef.current === 'numeric') {
        if (
          rawChar === '.' &&
          (!allowDecimalRef.current || current.includes('.'))
        ) {
          return;
        }
        applyValue(current + rawChar);
        return;
      }

      const charToInsert = isShiftRef.current
        ? rawChar.toUpperCase()
        : rawChar;
      const nextValue = current + charToInsert;
      setReactInputValue(el, nextValue);
      syncShiftState(shouldAutoCapitalize(el.value, contextKindRef.current));
    },
    [applyValue, syncShiftState]
  );

  const insertSuggestion = useCallback(
    (text: string) => {
      const el = activeElRef.current;
      if (!el) return;

      const current = el.value;
      if (modeRef.current === 'numeric') {
        applyValue(text);
        return;
      }

      if (contextKindRef.current === 'email') {
        if (text === '@gmail.com' && current.includes('@')) {
          const localPart = current.slice(0, current.indexOf('@'));
          applyValue(localPart ? `${localPart}@gmail.com` : current);
          return;
        }
        applyValue(current + text);
        return;
      }

      const needsSpace =
        current.length > 0 && !current.endsWith(' ') && !text.startsWith('.');
      applyValue(`${current}${needsSpace ? ' ' : ''}${text}`);
    },
    [applyValue]
  );

  const backspaceOnce = useCallback(() => {
    const el = activeElRef.current;
    if (!el || el.value.length === 0) return;
    applyValue(el.value.slice(0, -1));
  }, [applyValue]);

  const startBackspaceHold = useCallback(() => {
    stopBackspaceHold();
    backspaceOnce();

    backspaceTimeoutRef.current = window.setTimeout(() => {
      backspaceIntervalRef.current = window.setInterval(() => {
        backspaceOnce();
      }, BACKSPACE_REPEAT_INTERVAL_MS);
    }, BACKSPACE_HOLD_DELAY_MS);
  }, [backspaceOnce, stopBackspaceHold]);

  const toggleShift = useCallback(() => {
    syncShiftState(!isShiftRef.current);
  }, [syncShiftState]);

  const toggleSymbols = useCallback(() => {
    setIsSymbols((prev) => !prev);
    syncShiftState(false);
  }, [syncShiftState]);

  return {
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
  };
}
