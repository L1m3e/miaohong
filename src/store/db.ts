import { Dexie, liveQuery, type EntityTable } from 'dexie'
import { useEffect, useState } from 'react'
import type { PracticeResult } from '../core/history'
import { moveReadings, type OwnText, type TextForm } from '../core/ownText'
import type { Language } from '../core/practiceText'

export const db = new Dexie('miaohong') as Dexie & {
  texts: EntityTable<OwnText, 'id'>
  results: EntityTable<PracticeResult, 'id'>
  /** 上次导出的时间：{ key: 'lastExportAt', value } */
  meta: EntityTable<{ key: string; value: number }, 'key'>
}

// 只写要用来查找和排序的字段，其他字段不用列。以后要改，就增加一个 version，不能改这一行。
db.version(1).stores({ texts: 'id, createdAt, updatedAt', results: 'id, at, [language+at]', meta: 'key' })

/**
 * 请浏览器不要在空间不够时清掉数据。浏览器自己决定同不同意，不同意也不影响使用。
 * 在存下第一份数据以后才申请，因为 Firefox 会弹出询问。
 */
async function requestPersistence(): Promise<void> {
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist()
  } catch {
    // 旧的浏览器没有这个功能
  }
}

/** 所有文本，新加的在前 */
export const listTexts = async () => (await db.texts.orderBy('createdAt').toArray()).toReversed()

/** 没有这一篇时是 null */
export const getText = async (id: string) => (await db.texts.get(id)) ?? null

/** 某种语言的所有成绩，按时间从早到晚 */
export const listResults = (language: Language) =>
  db.results.where('[language+at]').between([language, Dexie.minKey], [language, Dexie.maxKey]).toArray()

interface TextDraft {
  title: string
  form: TextForm
  content: string
}

export async function addText(draft: TextDraft): Promise<void> {
  const now = Date.now()
  await db.texts.add({ ...draft, id: crypto.randomUUID(), readings: {}, createdAt: now, updatedAt: now })
  void requestPersistence()
}

export const editText = (text: OwnText, draft: TextDraft) =>
  db.texts.update(text.id, {
    ...draft,
    readings: moveReadings(text.content, draft.content, text.readings),
    updatedAt: Date.now(),
  })

/** 改一个字的拼音。index 是全文第几个汉字，reading 是 null 时恢复自动标的拼音。 */
export const setReading = (id: string, index: number, reading: string | null) =>
  db.texts.where('id').equals(id).modify((text) => {
    const readings: Record<number, string> = { ...text.readings }
    if (reading === null) delete readings[index]
    else readings[index] = reading
    text.readings = readings
    text.updatedAt = Date.now()
  })

export const deleteText = (id: string) => db.texts.delete(id)

/** 同一轮重复保存时只留一份 */
export async function saveResult(result: PracticeResult): Promise<void> {
  await db.results.put(result)
  void requestPersistence()
}

/**
 * 读数据库，内容变了自动更新，别的标签页改了也会更新。读完之前是 undefined，读不了是 'failed'。
 * query 必须是不变的函数，否则每次重画都会重新读。
 */
export function useLive<T>(query: () => Promise<T>): T | undefined | 'failed' {
  const [state, setState] = useState<{ query: () => Promise<T>; value: T | 'failed' }>()
  useEffect(() => {
    let cancelled = false
    const fail = () => {
      if (!cancelled) setState({ query, value: 'failed' })
    }
    // 数据库打不开时，liveQuery 不会报错，只会一直没有结果，所以要另外检查
    db.open().catch(fail)
    const subscription = liveQuery(query).subscribe({ next: (value) => setState({ query, value }), error: fail })
    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [query])
  return state?.query === query ? state.value : undefined
}
