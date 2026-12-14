export type EditableElement = HTMLInputElement | HTMLTextAreaElement;
export type VirtualKeyboardMode = 'text' | 'numeric';
export type InputContextKind = 'email' | 'team' | 'numeric' | 'general';

const NON_TEXT_INPUT_TYPES = new Set([
  'file',
  'checkbox',
  'radio',
  'submit',
  'button',
  'reset',
  'hidden',
  'range',
  'color',
  'date',
  'datetime-local',
  'month',
  'week',
  'time',
  'image',
]);

export function isEditableTextElement(
  target: EventTarget | null
): target is EditableElement {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target instanceof HTMLTextAreaElement) {
    return !target.disabled && !target.readOnly;
  }

  if (target instanceof HTMLInputElement) {
    if (target.disabled || target.readOnly) {
      return false;
    }
    const inputType = (target.type || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(inputType);
  }

  return false;
}

export function getVirtualKeyboardMode(
  el: EditableElement
): VirtualKeyboardMode {
  if (el instanceof HTMLInputElement) {
    const type = (el.type || '').toLowerCase();
    const inputMode = (el.getAttribute('inputmode') || '').toLowerCase();
    if (
      type === 'number' ||
      type === 'tel' ||
      inputMode === 'numeric' ||
      inputMode === 'decimal'
    ) {
      return 'numeric';
    }
  }
  return 'text';
}

export function getInputContextKind(el: EditableElement): InputContextKind {
  if (getVirtualKeyboardMode(el) === 'numeric') {
    return 'numeric';
  }

  if (el instanceof HTMLInputElement) {
    const type = (el.type || '').toLowerCase();
    const inputMode = (el.getAttribute('inputmode') || '').toLowerCase();
    if (type === 'email' || inputMode === 'email') {
      return 'email';
    }
  }

  const hint = [
    el.placeholder || '',
    el.getAttribute('aria-label') || '',
    el.name || '',
  ]
    .join(' ')
    .toLowerCase();

  if (hint.includes('email') || hint.includes('gmail')) {
    return 'email';
  }

  if (
    hint.includes('đội') ||
    hint.includes('nhóm') ||
    hint.includes('thử thách') ||
    hint.includes('50km') ||
    hint.includes('tên')
  ) {
    return 'team';
  }

  return 'general';
}

export function shouldAutoCapitalize(
  value: string,
  contextKind: InputContextKind
): boolean {
  if (contextKind === 'email' || contextKind === 'numeric') {
    return false;
  }
  if (value.length === 0) {
    return true;
  }
  return /[.!?]\s+$/.test(value);
}

export function allowsDecimalInput(el: EditableElement): boolean {
  if (!(el instanceof HTMLInputElement)) {
    return false;
  }
  const inputMode = (el.getAttribute('inputmode') || '').toLowerCase();
  const step = (el.getAttribute('step') || '').toLowerCase();
  return inputMode === 'decimal' || step === 'any' || step.includes('.');
}

export function setReactInputValue(
  el: EditableElement,
  nextValue: string
): void {
  const maxLength = el.maxLength;
  const clampedValue =
    maxLength > 0 && nextValue.length > maxLength
      ? nextValue.slice(0, maxLength)
      : nextValue;

  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;

  if (nativeSetter) {
    nativeSetter.call(el, clampedValue);
  } else {
    el.value = clampedValue;
  }

  el.dispatchEvent(new Event('input', { bubbles: true }));
}
