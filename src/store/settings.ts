import { useSyncExternalStore } from 'react'

export const pinyinModes = ['always', 'on-error', 'never'] as const
export type PinyinMode = (typeof pinyinModes)[number]

export interface Settings {
  pinyin: PinyinMode
}

const KEY = 'miaohong:settings'
const defaults: Settings = { pinyin: 'always' }

/** 存的内容可能是旧版本的，也可能被改坏了，只取认识的部分。 */
export function parseSettings(stored: string | null): Settings {
  let value: unknown
  try {
    value = JSON.parse(stored ?? '')
  } catch {
    return defaults
  }
  const { pinyin } = (value ?? {}) as Partial<Settings>
  return { pinyin: pinyinModes.find((mode) => mode === pinyin) ?? defaults.pinyin }
}

function load(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY))
  } catch {
    return defaults // 浏览器禁止了存储
  }
}

let current: Settings | undefined
const listeners = new Set<() => void>()

const getSettings = () => (current ??= load())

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
