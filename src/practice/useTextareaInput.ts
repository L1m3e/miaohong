import { useEffect, type Dispatch, type RefObject } from 'react'
import type { Action } from '../core/session'
import { InputReader } from '../input/inputReader'
import { SENTINEL } from '../input/textarea'

const eventTypes = ['compositionstart', 'compositionend', 'input', 'keydown', 'blur'] as const

/** 会让光标离开末尾的键。光标不在末尾时，占位字符就不起作用了。 */
const caretKeys = /^(Arrow|Home$|End$|Page)/

/** 粘贴、拖放、撤销都不是打字 */
const blockedInputTypes = /^(insertFrom(Paste|Drop|Yank)|history)/

/** 把 textarea 接到 dispatch 上。所有判断都在 InputReader 和 core/ 里，这里只处理 DOM。 */
export function useTextareaInput(
  textareaRef: RefObject<HTMLTextAreaElement | null>,
  dispatch: Dispatch<Action>,
  onEnter: () => void,
): void {
  useEffect(() => {
    const textarea = textareaRef.current!
    const reader = new InputReader()
    const controller = new AbortController()
    const { signal } = controller
    let timer: ReturnType<typeof setTimeout> | undefined

    const clear = () => {
      if (reader.composing) return
      textarea.value = SENTINEL
      textarea.setSelectionRange(SENTINEL.length, SENTINEL.length)
      reader.reset()
    }

    const onEvent = (event: Event) => {
      const inputType = event instanceof InputEvent ? event.inputType : undefined
      const actions = reader.read({ type: event.type, inputType, value: textarea.value }, performance.now())
      for (const action of actions) dispatch(action)
      // 退格会删掉占位字符，要马上补回去，否则紧接着的下一次退格会丢
      if (!reader.composing && textarea.value === '') clear()
      // 打出文字时不能在事件里直接清空，输入法可能还没有处理完，所以等这一轮事件结束
      if (event.type === 'input' || event.type === 'compositionend') {
        clearTimeout(timer)
        timer = setTimeout(clear, 0)
      }
    }
    for (const type of eventTypes) textarea.addEventListener(type, onEvent, { signal })

    textarea.addEventListener(
      'keydown',
      (event) => {
        // 229 表示这个键由输入法处理。Safari 选字的回车在 compositionend 之后才到，只能靠它分辨。
        if (event.isComposing || event.keyCode === 229) return
        if (caretKeys.test(event.key)) event.preventDefault()
        if (event.key === 'Enter') {
          event.preventDefault()
          onEnter()
        }
      },
      { signal },
    )
    textarea.addEventListener(
      'beforeinput',
      (event) => {
        if (blockedInputTypes.test(event.inputType)) event.preventDefault()
      },
      { signal },
    )

    clear()
    textarea.focus({ preventScroll: true })
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [textareaRef, dispatch, onEnter])
}
