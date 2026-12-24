import { describe, expect, it } from 'vitest'
import { formatFile, isRecording, parsePath } from './recordingsPlugin.ts'

describe('parsePath', () => {
  it('接受固定的浏览器名和项目名', () => {
    expect(parsePath('/safari')).toEqual({ browser: 'safari', id: undefined })
    expect(parsePath('/chrome/whole-line')).toEqual({ browser: 'chrome', id: 'whole-line' })
  })

  it.each(['/', '/opera', '/chrome/../../x', '/chrome/a/b', '/chrome/a.json', '/chrome/%2e%2e'])(
    '拒绝 %s，不会写到别的文件夹',
    (url) => expect(parsePath(url)).toBeNull(),
  )
})

describe('isRecording', () => {
  it('检查基本格式', () => {
    expect(isRecording({ text: '', events: [{ t: 0, type: 'focus' }] })).toBe(true)
    expect(isRecording({ text: '', events: [] })).toBe(false)
    expect(isRecording({ text: 1, events: [{ t: 0, type: 'focus' }] })).toBe(false)
    expect(isRecording({ text: '', events: [null] })).toBe(false)
    expect(isRecording(null)).toBe(false)
  })
})

describe('formatFile', () => {
  it('写出的 JSON 可以原样读回来，每个事件占一行', () => {
    const event = { t: 1, type: 'input', data: '你"好', value: '\u200B你', caret: 2 }
    const file = { userAgent: 'x', recordings: { a: { text: '你', events: [event, event] }, b: { text: '', events: [event] } } }
    const output = formatFile(file)
    expect(JSON.parse(output)).toEqual(file)
    expect(output.split('\n').filter((line) => line.includes('"type"'))).toHaveLength(3)
  })
})
