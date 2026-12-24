import type { RecordedEvent } from '../../input/recording'

const eventTypes = [
  'keydown',
  'keyup',
  'beforeinput',
  'input',
  'compositionstart',
  'compositionupdate',
  'compositionend',
  'focus',
  'blur',
] as const

function describe(event: Event): Partial<RecordedEvent> {
  if (event instanceof KeyboardEvent) {
    const { key, code, keyCode, isComposing } = event
    return { key, code, keyCode, ...(isComposing && { composing: true }) }
  }
  if (event instanceof InputEvent) {
    const { inputType, data, isComposing } = event
    return { inputType, data, ...(isComposing && { composing: true }) }
  }
  if (event instanceof CompositionEvent) return { data: event.data }
  return {}
}

/** 按触发的先后顺序记录 textarea 上的事件。返回取消监听的函数。 */
export function recordEvents(
  textarea: HTMLTextAreaElement,
  startedAt: number,
  onEvent: (event: RecordedEvent) => void,
): () => void {
  const listener = (event: Event) => {
    onEvent({
      t: Math.round(performance.now() - startedAt),
      type: event.type,
      ...describe(event),
      value: textarea.value,
      caret: textarea.selectionEnd,
    })
  }
  for (const type of eventTypes) textarea.addEventListener(type, listener)
  return () => {
    for (const type of eventTypes) textarea.removeEventListener(type, listener)
  }
}
