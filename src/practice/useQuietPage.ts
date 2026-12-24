import { useEffect, type RefObject } from 'react'

const setQuiet = (quiet: boolean) => document.documentElement.toggleAttribute('data-typing', quiet)
const restore = () => setQuiet(false)

/** 打字时把页面上的其他东西淡下去。动一下鼠标、离开输入框或者打完，就恢复。 */
export function useQuietPage(textareaRef: RefObject<HTMLTextAreaElement | null>, finished: boolean): void {
  useEffect(() => {
    const textarea = textareaRef.current!
    const quiet = () => setQuiet(true)
    textarea.addEventListener('input', quiet)
    textarea.addEventListener('blur', restore)
    window.addEventListener('pointermove', restore)
    return () => {
      textarea.removeEventListener('input', quiet)
      textarea.removeEventListener('blur', restore)
      window.removeEventListener('pointermove', restore)
      restore()
    }
  }, [textareaRef])

  useEffect(() => {
    if (finished) restore()
  }, [finished])
}
