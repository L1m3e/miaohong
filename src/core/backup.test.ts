import { expect, it } from 'vitest'
import { parseBackup } from './backup'

const text = { id: 't1', title: '早发白帝城', form: 'zh-verse', content: '朝辞白帝彩云间', readings: { 0: 'zhāo' }, createdAt: 1, updatedAt: 2 }
const result = { id: 'r1', at: 3, language: 'zh', kind: 'words', level: 'easy', title: null, ms: 1000, correct: 5, inputs: 6, wrongs: 1 }
const backup = { app: 'miaohong', version: 1, exportedAt: 9, settings: { pinyin: 'never' }, texts: [text], results: [result] }

it('读回导出的内容', () => {
  expect(parseBackup(JSON.stringify(backup))).toEqual({ ok: true, backup, broken: 0 })
})

it('去掉不认识的字段，跳过格式不对的几条', () => {
  const json = JSON.stringify({
    ...backup,
    texts: [{ ...text, extra: 1 }, { ...text, form: 'poem' }, { ...text, content: '' }, { ...text, readings: { a: 'b' } }, null],
    results: [result, { ...result, ms: -1 }, { ...result, correct: '5' }, { ...result, kind: 'other' }],
  })
  expect(parseBackup(json)).toEqual({ ok: true, backup, broken: 7 })
})

it('缺少的部分当作没有', () => {
  expect(parseBackup('{"app":"miaohong","version":1}')).toMatchObject({ ok: true, backup: { texts: [], results: [], exportedAt: 0 } })
})

it.each(['', '[]', 'null', '{"app":"other","version":1}', '{"app":"miaohong"}'])('不是备份文件：%s', (json) => {
  expect(parseBackup(json)).toEqual({ ok: false, reason: 'not-backup' })
})

it('来自更新的版本', () => {
  expect(parseBackup('{"app":"miaohong","version":2}')).toEqual({ ok: false, reason: 'too-new' })
})
