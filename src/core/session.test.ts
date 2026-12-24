import { describe, expect, it } from 'vitest'
import { createText, groupAt, splitChars } from './practiceText'
import { accuracy, charsPerMinute, completedGroups, scoreGroups, speed } from './score'
import { createSession, elapsedMs, isFinished, reduce, type Action, type Session } from './session'

const run = (session: Session, ...actions: Action[]) => actions.reduce(reduce, session)
const compose = (letters: string, at: number): Action => ({ type: 'compose', letters, at })
const commit = (text: string, at: number, direct = false): Action => ({ type: 'commit', text, direct, at })
const remove = (at: number, unit: 'char' | 'word' | 'group' = 'char'): Action => ({ type: 'delete', unit, at })

const poem = () => createSession(createText('zh', ['床前明月光，', '疑是地上霜。']))
const english = () => createSession(createText('en', ['one two.', 'Go on.']))
const typedText = ({ typed }: Session) => typed.join('')

describe('splitChars', () => {
  it('emoji 和生僻字算一个字', () => {
    expect(splitChars('🆕𠮷好')).toEqual(['🆕', '𠮷', '好'])
  })
})

describe('groupAt', () => {
  it('组的边界', () => {
    const { text } = poem()
    expect([0, 5, 6, 11, 12].map((index) => groupAt(text, index))).toEqual([0, 0, 1, 1, 1])
  })
})

describe('选字', () => {
  it('拼写过程中不判断对错', () => {
    const session = run(poem(), compose('c', 0), compose('chuang', 500))
    expect(session.letters).toBe('chuang')
    expect(session.typed).toEqual([])
    expect(session.groups[0]!.inputs).toBe(0)
  })

  it('一次出来好几个字，逐字判断', () => {
    const session = run(poem(), compose('chuang', 0), commit('床钱明', 1000))
    expect(typedText(session)).toBe('床钱明')
    expect(session.letters).toBe('')
    expect(session.groups[0]).toMatchObject({ inputs: 3, wrongs: 1 })
  })

  it('多出来的字算进下一组', () => {
    const session = run(poem(), compose('c', 0), commit('床前明月光，疑是', 8000))
    expect(typedText(session)).toBe('床前明月光，疑是')
    expect(session.groups.map(({ inputs }) => inputs)).toEqual([6, 2])
  })

  it('取消拼写，什么也不会发生', () => {
    const session = run(poem(), compose('ni', 0), compose('', 300))
    expect(session).toMatchObject({ typed: [], letters: '' })
  })

  it('全部打完就结束，之后的输入不再理会', () => {
    const done = run(poem(), compose('c', 0), commit('床前明月光，疑是地上霜。多了', 4000))
    expect(isFinished(done)).toBe(true)
    expect(done.typed).toHaveLength(12)
    expect(run(done, remove(5000), commit('再', 6000))).toBe(done)
    expect(elapsedMs(done, 99_000)).toBe(4000)
  })
})

describe('输入法不对', () => {
  it('打中文时出现字母：不算错，不计时，提示切换', () => {
    const session = run(poem(), commit('c', 0, true), commit('h', 100, true))
    expect(session).toMatchObject({ typed: [], imeHint: 'chinese', lastAt: null })
    expect(session.groups[0]!.inputs).toBe(0)
    // 多按的空格不会让提示消失，开始拼写才会
    expect(run(session, commit(' ', 200, true)).imeHint).toBe('chinese')
    expect(run(session, compose('c', 900)).imeHint).toBeNull()
  })

  it('拼写时按回车得到的字母：不算错，也不用提示', () => {
    expect(run(poem(), compose('chuang', 0), commit('chuang', 500))).toMatchObject({ typed: [], imeHint: null })
  })

  it('打英文时开着中文输入法：一开始拼写就提示', () => {
    const session = run(english(), compose('o', 0))
    expect(session.imeHint).toBe('english')
    expect(run(session, commit('哦', 300))).toMatchObject({ typed: [], imeHint: 'english' })
  })
})

describe('退格', () => {
  it('删一个字，可以退回上一组', () => {
    const session = run(poem(), compose('c', 0), commit('床前明月光。', 1000), remove(1500), commit('，', 2000, true))
    expect(typedText(session)).toBe('床前明月光，')
    // 改对了，但仍然算错过一次
    expect(session.groups[0]).toMatchObject({ inputs: 7, wrongs: 1 })
    expect(scoreGroups(session, 0, 0)).toMatchObject({ correct: 6, inputs: 7, wrongs: 1 })
    expect(accuracy(scoreGroups(session, 0, 0))).toBe(6 / 7)
  })

  it('按词删除，停在空格后面', () => {
    const typed = run(english(), commit('one tw', 0, true))
    expect(typedText(run(typed, remove(10, 'word')))).toBe('one ')
    expect(typedText(run(typed, remove(10, 'word'), remove(20, 'word')))).toBe('')
  })

  it('按词和按组删除，都不会越过这一组的开头', () => {
    const typed = run(poem(), commit('床前明月光，疑是', 0))
    expect(typedText(run(typed, remove(10, 'word')))).toBe('床前明月光，')
    expect(typedText(run(typed, remove(10, 'group')))).toBe('床前明月光，')
  })

  it('没有字时退格没有影响', () => {
    expect(run(poem(), remove(0))).toEqual(poem())
  })
})

describe('计时', () => {
  it('中文从开始拼写算起，不是从选字算起', () => {
    const session = run(poem(), compose('c', 1000), commit('床', 3000))
    expect(elapsedMs(session, 3000)).toBe(2000)
  })

  it('停顿超过 5 秒，只算 5 秒', () => {
    const session = run(poem(), compose('c', 0), commit('床', 1000))
    expect(elapsedMs(session, 4000)).toBe(4000)
    expect(elapsedMs(session, 60_000)).toBe(6000)
    expect(elapsedMs(run(session, compose('q', 60_000)), 60_000)).toBe(6000)
  })

  it('在候选框里翻页也算在输入，时间不会停', () => {
    const session = run(poem(), compose('c', 0), { type: 'activity', at: 4000 }, commit('床', 8000))
    expect(elapsedMs(session, 8000)).toBe(8000)
  })

  it('没开始打字时，按键不会启动计时', () => {
    expect(run(poem(), { type: 'activity', at: 0 }).lastAt).toBeNull()
  })

  it('切换窗口时立刻暂停，再次输入时继续', () => {
    const away = run(poem(), compose('c', 0), commit('床', 1000), { type: 'blur', at: 2000 })
    expect(elapsedMs(away, 50_000)).toBe(2000)
    // Chrome 会在失去焦点后把字母当成文字提交，这不能重新启动计时
    const flushed = run(away, commit('qian', 2005))
    expect(elapsedMs(flushed, 50_000)).toBe(2000)
    expect(elapsedMs(run(flushed, compose('q', 50_000), commit('前', 51_000)), 51_000)).toBe(3000)
  })

  it('一次选字跨两组时，用时按字数分，包括拼写的时间', () => {
    const session = run(poem(), compose('c', 0), compose('ch', 3000), commit('床前明月光，疑是', 8000))
    expect(session.groups.map(({ ms }) => ms)).toEqual([6000, 2000])
  })

  it('各组的用时加起来等于总用时', () => {
    const session = run(poem(), compose('c', 0), commit('床前明月光。疑', 3000), remove(3500), remove(4000), commit('，', 4600, true), compose('y', 5000), commit('疑是地上霜。', 9000))
    expect(session.groups.reduce((sum, { ms }) => sum + ms, 0)).toBeCloseTo(9000)
  })
})

describe('速度', () => {
  it('中文按字，包括标点', () => {
    const session = run(poem(), compose('c', 0), commit('床前明月光，', 4000))
    expect(completedGroups(session)).toBe(1)
    expect(speed(scoreGroups(session, 0, 0), 'zh')).toBe(90)
  })

  it('打错的字不算进速度', () => {
    const session = run(poem(), compose('c', 0), commit('床钱明月光，', 4000))
    expect(speed(scoreGroups(session, 0, 0), 'zh')).toBe(75)
  })

  it('英文 5 个字符算一个词', () => {
    const session = run(english(), commit('o', 0, true), commit('ne two.', 4000, true))
    const score = scoreGroups(session, 0, 0)
    expect(charsPerMinute(score)).toBe(120)
    expect(speed(score, 'en')).toBe(24)
  })

  it('还没有用时的时候是 0，不是无穷大', () => {
    expect(speed(scoreGroups(run(poem(), commit('床', 0)), 0, 0), 'zh')).toBe(0)
  })
})
