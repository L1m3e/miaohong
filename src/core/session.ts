import { judge } from './judge'
import { isLetters } from './pinyin/letters'
import { groupAt, groupStart, splitChars, type PracticeText } from './practiceText'

/** 用户做的事。at 是发生的时间（毫秒），由外面传入，方便测试。 */
export type Action =
  /** 正在拼写。letters 是还没选字的字母，空字符串表示取消了拼写。 */
  | { type: 'compose'; letters: string; at: number }
  /** 得到了文字。direct 表示没有经过拼写，直接打出来的。 */
  | { type: 'commit'; text: string; direct: boolean; at: number }
  | { type: 'delete'; unit: 'char' | 'word' | 'group'; at: number }
  /** 按了键但没有文字变化，例如在候选框里翻页 */
  | { type: 'activity'; at: number }
  | { type: 'blur'; at: number }

export interface Session {
  text: PracticeText
  /** 已经打出来的字，长度就是当前位置 */
  typed: readonly string[]
  letters: string
  /** 这次拼写最后一次全是字母时的内容。分几次选字时，前面的字母会变成字，所以要另外记下来。 */
  spelling: string
  /** 这一轮每一次得到文字的记录，按时间排列。改掉的也在里面。 */
  commits: readonly Commit[]
  /** 每一组：用时、输入次数、其中打错的次数 */
  groups: readonly GroupRecord[]
  /** 从上一次选字到现在的用时，还没有分给任何一组 */
  pendingMs: number
  /** 上一次输入的时间。null 表示没有在计时。 */
  lastAt: number | null
  /** 输入法不对时提示要切换到哪一种 */
  imeHint: 'chinese' | 'english' | null
}

export interface Commit {
  /** 选字之前打的字母，可能带空格。直接打出来的文字没有字母，是空字符串。 */
  letters: string
  /** 第一个字在 text.chars 里的位置 */
  start: number
  /** 得到的字，不包括被忽略的 */
  chars: readonly string[]
}

export interface GroupRecord {
  ms: number
  inputs: number
  wrongs: number
}

/** 两次输入之间最多算这么久，更长的停顿不计时。 */
export const MAX_GAP_MS = 5000

export function createSession(text: PracticeText): Session {
  return {
    text,
    typed: [],
    letters: '',
    spelling: '',
    commits: [],
    groups: text.groupEnds.map(() => ({ ms: 0, inputs: 0, wrongs: 0 })),
    pendingMs: 0,
    lastAt: null,
    imeHint: null,
  }
}

export const isFinished = ({ text, typed }: Session) => typed.length >= text.chars.length

function gap(session: Session, now: number): number {
  return session.lastAt === null ? 0 : Math.min(Math.max(now - session.lastAt, 0), MAX_GAP_MS)
}

/** 到 now 为止的有效用时。停顿超过 5 秒后不再增加。 */
export function elapsedMs(session: Session, now: number): number {
  return session.groups.reduce((sum, { ms }) => sum + ms, 0) + session.pendingMs + gap(session, now)
}

/** 记下这一刻。之前没有在计时的话，从这一刻开始。 */
function tick(session: Session, at: number): Session {
  return { ...session, pendingMs: session.pendingMs + gap(session, at), lastAt: at }
}

/** 只在已经开始计时后才记，不会启动计时。 */
const tickIfRunning = (session: Session, at: number) => (session.lastAt === null ? session : tick(session, at))

export function reduce(session: Session, action: Action): Session {
  if (isFinished(session)) return session
  switch (action.type) {
    case 'compose':
      return compose(session, action.letters, action.at)
    case 'commit':
      return commit(session, action.text, action.direct, action.at)
    case 'delete':
      return remove(session, action.unit, action.at)
    case 'activity':
      return tickIfRunning(session, action.at)
    case 'blur':
      return { ...tickIfRunning(session, action.at), lastAt: null }
  }
}

function compose(session: Session, letters: string, at: number): Session {
  const next = letters === '' ? tickIfRunning(session, at) : tick(session, at)
  if (letters === '') return { ...next, letters, spelling: '' }
  const spelling = isLetters(letters) ? letters : session.spelling
  // 出现了拼写，说明开着中文输入法：打英文时提示切换，打中文时说明已经切换好了
  return { ...next, letters, spelling, imeHint: session.text.language === 'en' ? 'english' : null }
}

function commit(session: Session, input: string, direct: boolean, at: number): Session {
  const { text } = session
  const typed = [...session.typed]
  const judged = new Map<number, { inputs: number; wrongs: number }>()
  let imeHint: Session['imeHint'] = null

  for (const char of splitChars(input)) {
    const index = typed.length
    if (index >= text.chars.length) break
    const expected = text.chars[index]!
    const group = groupAt(text, index)
    const verdict = judge(expected, char, index === groupStart(text, group))

    if (verdict === 'wrong-ime') {
      // 拼写时按回车或切换窗口，也会得到字母。这时输入法是对的，不用提示。
      const typedAscii = char.codePointAt(0)! < 128
      if (!typedAscii) imeHint = 'english'
      else if (direct) imeHint = 'chinese'
    }
    if (verdict !== 'correct' && verdict !== 'wrong') continue

    typed.push(char)
    const record = judged.get(group) ?? { inputs: 0, wrongs: 0 }
    record.inputs += 1
    if (verdict === 'wrong') record.wrongs += 1
    judged.set(group, record)
  }

  if (judged.size === 0) {
    // 被忽略的空格、数字不能让之前的提示消失
    return { ...tickIfRunning(session, at), letters: '', spelling: '', imeHint: imeHint ?? session.imeHint }
  }

  // 一次选字可能跨过几组，用时按每组的字数分，否则后一组的速度会虚高
  const ticked = tick(session, at)
  const total = typed.length - session.typed.length
  const groups = session.groups.map((group, index) => {
    const added = judged.get(index)
    if (!added) return group
    return {
      ms: group.ms + (ticked.pendingMs * added.inputs) / total,
      inputs: group.inputs + added.inputs,
      wrongs: group.wrongs + added.wrongs,
    }
  })
  const added: Commit = { letters: session.spelling, start: session.typed.length, chars: typed.slice(session.typed.length) }
  const next: Session = {
    ...ticked,
    typed,
    groups,
    commits: [...session.commits, added],
    pendingMs: 0,
    letters: '',
    spelling: '',
    imeHint,
  }
  return isFinished(next) ? { ...next, lastAt: null } : next
}

function remove(session: Session, unit: 'char' | 'word' | 'group', at: number): Session {
  const { text, typed } = session
  if (typed.length === 0) return tickIfRunning(session, at)

  const last = typed.length - 1
  const group = groupAt(text, last)
  const start = groupStart(text, group)
  let end = last
  if (unit === 'group') end = start
  if (unit === 'word') {
    // 先跳过光标前的空格，再删到上一个空格，最多删到这一组的开头
    while (end > start && typed[end] === ' ') end -= 1
    while (end > start && typed[end - 1] !== ' ') end -= 1
  }

  const ticked = tick(session, at)
  return {
    ...ticked,
    typed: typed.slice(0, end),
    groups: session.groups.map((record, index) =>
      index === group ? { ...record, ms: record.ms + ticked.pendingMs } : record,
    ),
    pendingMs: 0,
    imeHint: null,
  }
}
