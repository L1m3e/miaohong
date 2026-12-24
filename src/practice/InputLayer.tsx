import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { Language } from '../core/practiceText'
import { plainTextareaProps } from '../input/textarea'

interface InputLayerProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>
  language: Language
  letters: string
  /** 从第几个字母开始和要打的字对不上。没有就是 null。 */
  mismatch: number | null
  hint: string
  onFocusChange: (focused: boolean) => void
}

/**
 * 跟着当前位置走的一层：透明的 textarea，和正在拼写的字母。
 * 要直接放在文字区里面，位置相对于文字区里 data-state="current" 的元素计算。
 * 系统的候选框会出现在 textarea 下方，所以 textarea 要放在字母这一行，才不会挡住字母。
 */
export function InputLayer(props: InputLayerProps) {
  const { textareaRef, language, letters, mismatch, hint, onFocusChange } = props
  const layerRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  const place = useCallback(() => {
    const layer = layerRef.current!
    // 不能用父组件传来的 ref：子组件的 layout effect 先运行，那时父元素的 ref 还是 null
    const container = layer.parentElement!
    const current = container.querySelector('[data-state="current"]')
    if (!current) return
    const box = container.getBoundingClientRect()
    const anchor = (current.querySelector('.cell-below') ?? current).getBoundingClientRect()
    // 靠近右边时往左移，字母不能超出文字区
    const start = anchor.left - box.left
    const left = Math.min(start, Math.max(0, box.width - labelRef.current!.offsetWidth))
    layer.style.width = `${box.width - left}px`
    layer.style.height = `${anchor.height}px`
    layer.style.transform = `translate(${left}px, ${anchor.top - box.top}px)`
  }, [])

  // 每次重画都重新定位：打了字、字母变长、出现提示，位置都可能变
  useLayoutEffect(place)

  useEffect(() => {
    const observer = new ResizeObserver(place)
    observer.observe(layerRef.current!.parentElement!)
    return () => observer.disconnect()
  }, [place])

  // 当前行保持在窗口的上半部分。太靠下时，系统会把候选框翻到上方，挡住正在打的字。
  useLayoutEffect(() => {
    const current = layerRef.current!.parentElement!.querySelector('[data-state="current"]')
    if (!current) return
    const { top } = current.getBoundingClientRect()
    if (top > window.innerHeight * 0.1 && top < window.innerHeight * 0.48) return
    // 中文不用平滑滚动：滚动时开始拼写，候选框会出现在旧的位置
    const smooth = language === 'en' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollBy({ top: top - window.innerHeight * 0.3, behavior: smooth ? 'smooth' : 'instant' })
  })

  return (
    <div ref={layerRef} className="input-layer" data-language={language}>
      <textarea
        ref={textareaRef}
        {...plainTextareaProps}
        aria-label={language === 'zh' ? '在这里打中文' : '在这里打英文'}
        aria-describedby="practice-text"
        rows={1}
        onFocus={() => onFocusChange(true)}
        onBlur={() => onFocusChange(false)}
      />
      <span ref={labelRef} className={letters ? 'input-letters' : 'input-hint'} aria-live="polite">
        {letters ? (
          <>
            {letters.slice(0, mismatch ?? letters.length)}
            {mismatch !== null && <span className="input-mismatch">{letters.slice(mismatch)}</span>}
          </>
        ) : (
          hint
        )}
      </span>
    </div>
  )
}
