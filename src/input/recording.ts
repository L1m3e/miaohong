/** 录下来的一个浏览器事件。没有的字段不写，文件会小很多。 */
export interface RecordedEvent {
  /** 距离开始录制多少毫秒 */
  t: number
  /** 事件名。'reset' 不是浏览器事件，表示这时页面清空了 textarea。 */
  type: string
  inputType?: string
  data?: string | null
  /** event.isComposing，只在 true 时记录 */
  composing?: true
  key?: string
  code?: string
  keyCode?: number
  /** 事件触发时 textarea 的内容和光标位置 */
  value: string
  caret: number
}

/** 一个项目的录制结果 */
export interface Recording {
  /** 最后打出来的文字，不包括占位字符 */
  text: string
  events: RecordedEvent[]
}

/** 一个浏览器的全部录制，对应 src/input/recordings/ 里的一个文件 */
export interface RecordingFile {
  userAgent: string
  recordings: Record<string, Recording>
}
