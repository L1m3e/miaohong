import { useSyncExternalStore } from 'react'

/** 每一项能选的值，第一个是默认值 */
const choices = {
  pinyin: ['always', 'on-error', 'never'],
  language: ['zh', 'en'],
  zhKind: ['poems', 'sentences', 'words', 'texts'],
  enKind: ['sentences', 'words', 'texts'],
  level: ['easy', 'medium', 'hard'],
} as const

type Choices = { [Key in keyof typeof choices]: (typeof choices)[Key][number] }

export interface Settings extends Choices {
  /** 上次练的诗词 */
  poem: string
  /** 上次练的自己的文本，中文和英文分开记。没有练过是空的。 */
  zhText: string
  enText: string
}

export type PinyinMode = Settings['pinyin']

const KEY = 'miaohong:settings'

/** 存的内容可能是旧版本的，也可能被改坏了，只取认识的部分，其他用默认值。 */
export function parseSettings(stored: string | null): Settings {
  let value: Record<string, unknown> = {}
  try {
    value = Object(JSON.parse(stored ?? ''))
  } catch {
    // 不是 JSON，全部用默认值
  }
  const known = Object.entries(choices).map(([key, options]) => [
    key,
    options.find((option) => option === value[key]) ?? options[0],
  ])
  const text = (key: string, fallback: string) => (typeof value[key] === 'string' ? value[key] : fallback)
  return {
    ...(Object.fromEntries(known) as Choices),
    poem: text('poem', '静夜思'),
    zhText: text('zhText', ''),
    enText: text('enText', ''),
  }
}

function load(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY))
  } catch {
    return parseSettings(null) // 浏览器禁止了存储
  }
}

/** 这个浏览器里有没有存过设置 */
export function hasSavedSettings(): boolean {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return false
  }
}

let current: Settings | undefined
const listeners = new Set<() => void>()

export const getSettings = () => (current ??= load())

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function updateSettings(changes: Partial<Settings>): void {
  current = { ...getSettings(), ...changes }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // 存不下来也不影响这一次使用
  }
  for (const listener of listeners) listener()
}

export const useSettings = () => useSyncExternalStore(subscribe, getSettings)
