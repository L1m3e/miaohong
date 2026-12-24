import { kinds, type PracticeResult } from './history'
import { textForms, type OwnText } from './ownText'

/** 导出的文件。以后格式变了要增加 version，并且继续认识旧的。 */
export interface Backup {
  app: 'miaohong'
  version: 1
  exportedAt: number
  settings: unknown
  texts: OwnText[]
  results: PracticeResult[]
}

export type ParsedBackup =
  | { ok: true; backup: Backup; /** 格式不对、没有读进来的条数 */ broken: number }
  | { ok: false; reason: 'not-backup' | 'too-new' }

type Fields = Record<string, unknown>

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value)
const isAmount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0
const isFilled = (value: unknown) => typeof value === 'string' && value !== ''
const isOneOf = (options: readonly unknown[], value: unknown) => options.includes(value)

/** 只留下认识的字段，格式不对就返回 null */
function readText(value: unknown): OwnText | null {
  if (!isObject(value)) return null
  const { id, title, form, content, readings, createdAt, updatedAt } = value
  const valid =
    isFilled(id) &&
    typeof title === 'string' &&
    isOneOf(textForms, form) &&
    isFilled(content) &&
    isObject(readings) &&
    Object.entries(readings).every(([key, reading]) => /^\d+$/.test(key) && isFilled(reading)) &&
    isAmount(createdAt) &&
    isAmount(updatedAt)
  return valid ? ({ id, title, form, content, readings, createdAt, updatedAt } as OwnText) : null
}

function readResult(value: unknown): PracticeResult | null {
  if (!isObject(value)) return null
  const { id, at, language, kind, level, title, ms, correct, inputs, wrongs } = value
  const valid =
    isFilled(id) &&
    isOneOf(['zh', 'en'], language) &&
    isOneOf(kinds, kind) &&
    isOneOf(['easy', 'medium', 'hard', null], level) &&
    (title === null || typeof title === 'string') &&
    [at, ms, correct, inputs, wrongs].every(isAmount)
  return valid ? ({ id, at, language, kind, level, title, ms, correct, inputs, wrongs } as PracticeResult) : null
}

const list = (items: unknown): unknown[] => (Array.isArray(items) ? items : [])

export function parseBackup(json: string): ParsedBackup {
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch {
    return { ok: false, reason: 'not-backup' }
  }
  if (!isObject(value) || value.app !== 'miaohong' || !isAmount(value.version)) return { ok: false, reason: 'not-backup' }
  if ((value.version as number) > 1) return { ok: false, reason: 'too-new' }

  const texts = list(value.texts).map(readText)
  const results = list(value.results).map(readResult)
  const good = { texts: texts.filter((text) => text !== null), results: results.filter((result) => result !== null) }
  return {
    ok: true,
    backup: {
      app: 'miaohong',
      version: 1,
      exportedAt: isAmount(value.exportedAt) ? (value.exportedAt as number) : 0,
      settings: value.settings,
      ...good,
    },
    broken: texts.length + results.length - good.texts.length - good.results.length,
  }
}
