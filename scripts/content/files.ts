import { readFileSync } from 'node:fs'
import { buildEn, buildZh, polyphoneReport, type Sources } from './build'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')

const names = ['poems.txt', 'words-zh.txt', 'sentences-zh.txt', 'words-en.txt', 'passages-en.txt'] as const

/** 要生成的文件：路径和内容 */
export function generatedFiles(): Record<string, string> {
  const sources = Object.fromEntries(names.map((name) => [name, read(`data-src/${name}`)])) as Sources
  return {
    'src/data/zh.json': `${JSON.stringify(buildZh(sources), null, 1)}\n`,
    'src/data/en.json': `${JSON.stringify(buildEn(sources), null, 1)}\n`,
    'data-src/多音字核对表.md': polyphoneReport(sources),
  }
}

export const readGenerated = read
