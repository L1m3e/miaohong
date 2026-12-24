import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readCommit, usesFullPinyin } from '../core/pinyin/letters'
import { createText, splitChars } from '../core/practiceText'
import { createSession, elapsedMs, isFinished, reduce, type Action, type Session } from '../core/session'
import { readingsOf } from '../pinyin/dictionary'
import { InputReader } from './inputReader'
import type { RecordingFile } from './recording'

/** 用真实输入法在 Chrome 和 Safari 里录下的事件，见 /#/dev/recorder */
const load = (browser: string) =>
  JSON.parse(readFileSync(new URL(`./recordings/${browser}.json`, import.meta.url), 'utf8')) as RecordingFile

function toActions(file: RecordingFile, id: string): Action[] {
  const reader = new InputReader()
  return file.recordings[id]!.events.flatMap((event) => {
    if (event.type !== 'reset') return reader.read(event, event.t)
    reader.reset()
    return []
  })
}

/** 只看文字的增减，不判断对错 */
function plainText(actions: Action[]): string {
  let chars: string[] = []
  for (const action of actions) {
    if (action.type === 'commit') chars = [...chars, ...splitChars(action.text)]
    if (action.type === 'delete') chars = chars.slice(0, -1)
  }
  return chars.join('')
}

const lettersOf = (actions: Action[]) => actions.flatMap((action) => (action.type === 'compose' ? [action.letters] : []))

describe.each(['chrome', 'safari'])('重放 %s 的录制', (browser) => {
  const file = load(browser)
  const practise = (id: string, ...groups: string[]): Session =>
    toActions(file, id).reduce(reduce, createSession(createText('zh', groups)))

  it.each(Object.keys(file.recordings))('%s：得到的文字和 textarea 里的一样', (id) => {
    expect(plainText(toActions(file, id))).toBe(file.recordings[id]!.text)
  })

  it('打一个词：字母逐个出现，最后得到"你好"', () => {
    const actions = toActions(file, 'phrase')
    // Chrome 在 compositionend 之前，还会把选好的"你好"当作拼写内容发一次
    expect(lettersOf(actions).slice(0, 5)).toEqual(['n', 'ni', 'ni h', 'ni ha', 'ni hao'])
    expect(actions.filter(({ type }) => type === 'commit')).toMatchObject([{ text: '你好', direct: false }])
  })

  it('连续快打：全部打对，不丢字，也不重复', () => {
    const session = practise('fast', '春眠不觉晓，', '处处闻啼鸟。')
    expect(session.typed.join('')).toBe('春眠不觉晓，处处闻啼鸟')
    expect(session.groups).toMatchObject([
      { inputs: 6, wrongs: 0 },
      { inputs: 5, wrongs: 0 },
    ])
  })

  it('一次打完一句，跨过两组', () => {
    const session = practise('whole-line', '床前', '明月光')
    expect(isFinished(session)).toBe(true)
    const [first, second] = session.groups
    expect(first!.ms / 2).toBeCloseTo(second!.ms / 3)
  })

  it('一句分几次选：选完之前位置不动', () => {
    const actions = toActions(file, 'partial')
    expect(lettersOf(actions)).toContain('床qian ming yue guang')
    expect(actions.filter(({ type }) => type === 'commit')).toHaveLength(1)
    expect(practise('partial', '床前明月光').groups[0]).toMatchObject({ inputs: 5, wrongs: 0 })
  })

  it('记下选字之前打的字母，分几次选也完整', () => {
    for (const id of ['whole-line', 'partial']) {
      const [commit] = practise(id, '床前明月光').commits
      expect(readCommit(commit!, readingsOf)).toEqual(['chuang', 'qian', 'ming', 'yue', 'guang'])
    }
  })

  it('连续快打：认得出是全拼', () => {
    const { commits } = practise('fast', '春眠不觉晓，', '处处闻啼鸟。')
    // Safari 那次把 chuchu 打成了 chuhcu，前面有 3 次全拼，后面只有 2 次
    const typo = commits.findIndex(({ letters }) => letters.replaceAll(' ', '') === 'chuhcu')
    expect(usesFullPinyin(typo === -1 ? commits : commits.slice(0, typo), readingsOf)).toBe(true)
    if (typo !== -1) expect(usesFullPinyin(commits, readingsOf)).toBe(false)
  })

  it('标点：全部认出来，英文的点不算错，并提示切换输入法', () => {
    const session = practise('punctuation', '你好，。？！；：“”——……')
    expect(session.typed.join('')).toBe('你好，。？！；：“”——')
    expect(session.groups[0]).toMatchObject({ inputs: 12, wrongs: 0 })
    expect(session.imeHint).toBe('chinese')
  })

  it('取消拼写：没有打出字，也没有误删前面的字', () => {
    const actions = toActions(file, 'cancel')
    expect(actions.filter(({ type }) => type === 'commit' || type === 'delete')).toEqual([])
    expect(lettersOf(actions).at(-1)).toBe('')
  })

  it.each(['enter-letters', 'switch-window'])('%s：打出的字母不算错', (id) => {
    expect(practise(id, '你好')).toMatchObject({ typed: [], groups: [{ inputs: 0, wrongs: 0 }], imeHint: null })
  })

  it('切换窗口：离开的时间不计时', () => {
    const { events } = file.recordings['switch-window']!
    const first = events.find(({ type }) => type === 'compositionstart')!.t
    const left = events.find(({ type }) => type === 'blur')!.t
    const actions = toActions(file, 'switch-window').filter(({ at }) => at <= left + 10)
    const session = actions.reduce(reduce, createSession(createText('zh', ['你好'])))
    expect(session.lastAt).toBeNull()
    expect(elapsedMs(session, left + 60_000)).toBeLessThanOrEqual(left - first)
  })

  it('忘了切换输入法：不算错，提示切换', () => {
    expect(practise('wrong-ime', '你好')).toMatchObject({ typed: [], imeHint: 'chinese', lastAt: null })
  })
})
