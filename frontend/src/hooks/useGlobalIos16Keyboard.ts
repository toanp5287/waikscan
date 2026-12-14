import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  allowsDecimalInput,
  getVirtualKeyboardMode,
  isEditableTextElement,
  setReactInputValue,
  type EditableElement,
  type VirtualKeyboardMode,
} from '../utils/nativeInput';
import { isIos16Standalone } from '../utils/pwa';

export const GLOBAL_KEYBOARD_ATTR = 'data-global-ios16-keyboard';

export interface UseGlobalIos16KeyboardResult {
  isEnabled: boolean;
  isOpen: boolean;
  mode: VirtualKeyboardMode;
  allowDecimal: boolean;
  previewValue: string;
  placeholder: string;
  isShift: boolean;
  isSymbols: boolean;
  toggleShift: () => void;
  toggleSymbols: () => void;
  insertText: (text: string) => void;
  backspace: () => void;
  clearAll: () => void;
  pasteFromClipboard: () => Promise<void>;
  closeKeyboard: () => void;
}

export function useGlobalIos16Keyboard(): UseGlobalIos16KeyboardResult {
  const isEnabled = isIos16Standalone();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<VirtualKeyboardMode>('text');
  const [allowDecimal, setAllowDecimal] = useState(false);
  const [previewValue, setPreviewValue] = useState('');
  const [placeholder, setPlaceholder] = useState('');
  const [isShift, setIsShift] = useState(false);
  const [isSymbols, setIsSymbols] = useState(false);

  const activeElRef = useRef<EditableElement | null>(null);
  const previousInputModeRef = useRef<string | null>(null);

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
    restorePreviousInputMode();
    const el = activeElRef.current;
    activeElRef.current = null;
    if (el) {
      el.blur();
    }
    setIsOpen(false);
    setIsShift(false);
    setIsSymbols(false);
  }, [restorePreviousInputMode]);

  const activateForElement = useCallback(
    (el: EditableElement) => {
      if (activeElRef.current && activeElRef.current !== el) {
        restorePreviousInputMode();
      }

      const nextMode = getVirtualKeyboardMode(el);
      const nextDecimal = allowsDecimalInput(el);

      if (activeElRef.current !== el) {
        previousInputModeRef.current = el.getAttribute('inputmode');
        el.setAttribute('inputmode', 'none');
      }

      activeElRef.current = el;
      setMode(nextMode);
      setAllowDecimal(nextDecimal);
      setPreviewValue(el.value);
      setPlaceholder(el.placeholder || 'Nhập nội dung...');
      setIsSymbols(false);
      setIsOpen(true);

      window.setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    },
    [restorePreviousInputMode]
  );

  // Đóng bàn phím khi chuyển trang
  useEffect(() => {
    if (isOpen) {
      closeKeyboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Chừa khoảng trống đáy để nội dung cuộn lên trên bàn phím
  useEffect(() => {
    if (!isEnabled || !isOpen) {
      return;
    }
    const prevPadding = document.body.style.paddingBottom;
    document.body.style.paddingBottom = '300px';
    return () => {
      document.body.style.paddingBottom = prevPadding;
    };
  }, [isEnabled, isOpen]);

  // Tự động bắt sự kiện chạm / focus trên mọi <input> & <textarea>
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

  const applyValue = useCallback((nextValue: string) => {
    const el = activeElRef.current;
    if (!el || !el.isConnected) {
      closeKeyboard();
      return;
    }
    setReactInputValue(el, nextValue);
    setPreviewValue(el.value);
  }, [closeKeyboard]);

  const insertText = useCallback(
    (rawChar: string) => {
      const el = activeElRef.current;
      if (!el) return;

      const current = el.value;
      if (mode === 'numeric') {
        if (rawChar === '.' && (!allowDecimal || current.includes('.'))) {
          return;
        }
        applyValue(current + rawChar);
        return;
      }

      const charToInsert = isShift ? rawChar.toUpperCase() : rawChar;
      applyValue(current + charToInsert);
      if (isShift) {
        setIsShift(false);
      }
    },
    [allowDecimal, applyValue, isShift, mode]
  );

  const backspace = useCallback(() => {
    const el = activeElRef.current;
    if (!el) return;
    applyValue(el.value.slice(0, -1));
  }, [applyValue]);

  const clearAll = useCallback(() => {
    applyValue('');
  }, [applyValue]);

  const pasteFromClipboard = useCallback(async () => {
    if (!navigator.clipboard?.readText || !activeElRef.current) {
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      const sanitized =
        mode === 'numeric'
          ? text.replace(allowDecimal ? /[^0-9.]/g : /\D/g, '')
          : text;
      applyValue(activeElRef.current.value + sanitized);
    } catch {
      // Bỏ qua nếu iOS từ chối quyền đọc clipboard
    }
  }, [allowDecimal, applyValue, mode]);

  const toggleShift = useCallback(() => {
    setIsShift((prev) => !prev);
  }, []);

  const toggleSymbols = useCallback(() => {
    setIsSymbols((prev) => !prev);
    setIsShift(false);
  }, []);

  return {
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
  };
}
