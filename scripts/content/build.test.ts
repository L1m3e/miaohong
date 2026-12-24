import { describe, expect, it } from 'vitest'
import { pinyinPerChar, type Annotated } from '../../src/core/content'
import { parseMarked, buildZh } from './build'
import { generatedFiles, readGenerated } from './files'

const files = generatedFiles()

it.each(Object.keys(files))('%s 是最新的（改了 data-src/ 以后要运行 npm run content）', (path) => {
  expect(readGenerated(path)).toBe(files[path])
})

const build = (words: string) =>
  buildZh({ 'words-zh.txt': words, 'poems.txt': '', 'sentences-zh.txt': '', 'words-en.txt': '', 'passages-en.txt': '' })

describe('手动标的读音', () => {
  it('拆出文字和读音', () => {
    expect(parseMarked('朝(zhāo)辞白帝，还(huán)')).toEqual({
      chars: [...'朝辞白帝，还'],
      marks: new Map([[0, 'zhāo'], [5, 'huán']]),
    })
  })

  it('优先于 pinyin-pro', () => {
    expect(build('# 简单\n一日还(huán) 还有').words.easy).toEqual([['一日还', 'yī rì huán'], ['还有', 'hái yǒu']])
  })

  it('重复的词会报错', () => {
    expect(() => build('# 简单\n朋友\n# 中等\n朋友')).toThrow('"朋友"重复了')
  })
})

const zh = JSON.parse(files['src/data/zh.json']!) as ReturnType<typeof buildZh>

/** 每个分句的字数 */
const clauses = (title: string) => {
  const { paragraphs } = zh.poems.find((poem) => poem.title === title)!
  return paragraphs.map(([text]) => text.split(/[，。？！；、]/).filter(Boolean).map((clause) => clause.length).join(''))
}

describe('内容', () => {
  it('数量', () => {
    expect(zh.poems).toHaveLength(30)
    expect(zh.poems.filter(({ dynasty }) => dynasty === '唐')).toHaveLength(20)
    for (const words of Object.values(zh.words)) expect(words.length).toBeGreaterThanOrEqual(150)
    expect(zh.sentences.length).toBeGreaterThanOrEqual(50)
  })

  it('五言和七言每句字数相同，词按词牌的字数', () => {
    for (const { title } of zh.poems.slice(0, 20)) expect(clauses(title)[0], title).toMatch(/^(5+|7+)$/)
    expect(clauses('卜算子·咏梅')).toEqual(['5575', '5575'])
    expect(clauses('水调歌头')).toEqual(['556566555', '3334766555'])
    expect(clauses('念奴娇·赤壁怀古')).toEqual(['43643644546', '65443645446'])
    expect(clauses('定风波')).toEqual(['77727', '727727'])
    expect(clauses('如梦令')).toEqual(['6656226'])
    expect(clauses('一剪梅')).toEqual(['744744', '744744'])
    expect(clauses('青玉案·元夕')).toEqual(['7337445', '777445'])
    expect(clauses('西江月·夜行黄沙道中')).toEqual(['6676', '6676'])
    expect(clauses('清平乐·村居')).toEqual(['4576', '6666'])
    expect(clauses('浣溪沙')).toEqual(['777', '777'])
  })

  it('每个汉字都有读音', () => {
    const all: Annotated[] = [...Object.values(zh.words).flat(), ...zh.sentences, ...zh.poems.flatMap(({ paragraphs }) => paragraphs)]
    for (const item of all) {
      const readings = pinyinPerChar(item).filter(Boolean)
      expect(readings.join(' '), item[0]).toBe(item[1])
      expect(item[1], item[0]).toMatch(/^[\p{Ll}\p{M} ]+$/u)
    }
  })
})
