import type { Table } from 'dexie'
import type { Backup } from '../core/backup'
import { db } from './db'
import { getSettings, hasSavedSettings, parseSettings, updateSettings } from './settings'

const LAST_EXPORT = 'lastExportAt'

/** 上次导出是什么时候，之后又多了多少没有备份的 */
export async function backupStatus() {
  const lastExportAt = (await db.meta.get(LAST_EXPORT))?.value ?? null
  const since = lastExportAt ?? -1
  const [results, texts] = await Promise.all([
    db.results.where('at').above(since).count(),
    db.texts.where('updatedAt').above(since).count(),
  ])
  return { lastExportAt, results, texts }
}

const pad = (value: number) => String(value).padStart(2, '0')

/** 把所有数据下载成一个 JSON 文件 */
export async function exportBackup(): Promise<void> {
  const exportedAt = Date.now()
  const [texts, results] = await Promise.all([db.texts.toArray(), db.results.toArray()])
  const backup: Backup = { app: 'miaohong', version: 1, exportedAt, settings: getSettings(), texts, results }

  const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }))
  const link = document.createElement('a')
  const date = new Date(exportedAt)
  link.href = url
  link.download = `miaohong-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`
  link.click()
  // 马上释放的话，Safari 可能还没有开始下载
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  await db.meta.put({ key: LAST_EXPORT, value: exportedAt })
}

/** 只加入这里没有的，返回加了几条 */
async function addMissing<T extends { id: string }>(table: Table<T, string>, items: readonly T[]): Promise<number> {
  const existing = new Set(await table.toCollection().primaryKeys())
  const missing = new Map(items.filter(({ id }) => !existing.has(id)).map((item) => [item.id, item]))
  await table.bulkAdd([...missing.values()])
  return missing.size
}

/** 导入备份，不覆盖已有的数据。设置只在这个浏览器还没有存过设置时才用。 */
export async function importBackup({ exportedAt, settings, texts, results }: Backup) {
  const added = await db.transaction('rw', db.texts, db.results, db.meta, async () => {
    const wasEmpty = (await db.texts.count()) + (await db.results.count()) === 0
    const counts = {
      texts: await addMissing(db.texts as unknown as Table<(typeof texts)[number], string>, texts),
      results: await addMissing(db.results as unknown as Table<(typeof results)[number], string>, results),
    }
    // 原来是空的，现在所有数据都来自这个文件，也就是都有备份了
    if (wasEmpty) await db.meta.put({ key: LAST_EXPORT, value: exportedAt })
    return counts
  })
  if (!hasSavedSettings()) updateSettings(parseSettings(JSON.stringify(settings ?? null)))
  return added
}
