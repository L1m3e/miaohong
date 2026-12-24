import type { Action } from '../core/session'
import { SENTINEL } from './textarea'

/** 读取时需要的事件信息。真实事件和录制下来的事件都符合这个格式。 */
export interface TextareaEvent {
  type: string
  inputType?: string
  /** 事件触发时 textarea 的内容 */
  value: string
}

/**
 * 把 textarea 的事件翻译成动作，不碰 DOM，所以可以直接用录制的事件测试。
 *
 * 不依赖两个浏览器的事件顺序，只看两件事：是不是正在拼写，textarea 里多了什么。
 * 选字时 Chrome 是一次 insertCompositionText；Safari 是先 deleteCompositionText，
 * 再 insertFromComposition。但到 compositionend 时，两边 textarea 的内容都已经是最终结果。
 */
export class InputReader {
  /** 正在拼写。用自己的记录，不用 event.isComposing：Chrome 按 Esc 取消时，它已经是 false。 */
  composing = false
  /** textarea 里已经处理过的文字 */
  private consumed = ''
  private letters = ''

  read({ type, inputType = '', value }: TextareaEvent, at: number): Action[] {
    switch (type) {
      case 'compositionstart':
        this.composing = true
        return []
      case 'compositionend':
        this.composing = false
        return this.commit(value, false, at)
      case 'input':
        if (this.composing) return this.compose(value, inputType, at)
        if (inputType.startsWith('delete')) return this.remove(value, inputType, at)
        return this.commit(value, true, at)
      case 'keydown':
        return [{ type: 'activity', at }]
      case 'blur':
        return [{ type: 'blur', at }]
      default:
        return []
    }
  }

  /** textarea 清空以后调用 */
  reset(): void {
    this.consumed = ''
  }

  private compose(value: string, inputType: string, at: number): Action[] {
    // Safari 选字时会先删掉字母再放入文字。这两步都不用处理，接下来的 compositionend 会处理。
    if (inputType === 'deleteCompositionText' || inputType === 'insertFromComposition') return []
    const letters = this.unread(value)
    if (letters === this.letters) return []
    this.letters = letters
    return [{ type: 'compose', letters, at }]
  }

  private commit(value: string, direct: boolean, at: number): Action[] {
    const text = this.unread(value)
    const cancelled = text === '' && this.letters !== ''
    this.consumed += text
    this.letters = ''
    if (cancelled) return [{ type: 'compose', letters: '', at }]
    return text === '' ? [] : [{ type: 'commit', text, direct, at }]
  }

  private remove(value: string, inputType: string, at: number): Action[] {
    this.consumed = value.replaceAll(SENTINEL, '')
    if (inputType === 'deleteContentBackward') return [{ type: 'delete', unit: 'char', at }]
    if (inputType === 'deleteWordBackward') return [{ type: 'delete', unit: 'word', at }]
    if (/^delete(Soft|Hard)LineBackward$/.test(inputType)) return [{ type: 'delete', unit: 'group', at }]
    return []
  }

  /** textarea 里还没有处理过的部分 */
  private unread(value: string): string {
    const text = value.replaceAll(SENTINEL, '')
    let shared = 0
    while (shared < this.consumed.length && text[shared] === this.consumed[shared]) shared += 1
    return text.slice(shared)
  }
}
