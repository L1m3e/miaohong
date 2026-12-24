import { describe, expect, it } from 'vitest'
import zh from '../data/zh.json'
import { verseGroups } from './verse'

const poem = (title: string) => zh.poems.find((item) => item.title === title)!.paragraphs.map(([text]) => verseGroups(text!))

describe('诗词分组', () => {
  it('每个逗号和句号一组', () => {
    expect(poem('静夜思')).toEqual([['床前明月光，', '疑是地上霜。', '举头望明月，', '低头思故乡。']])
  })

  it('短句和同一句里后面的合并，后面没有就和前面的合并', () => {
    expect(verseGroups('知否，知否？应是绿肥红瘦。')).toEqual(['知否，知否？', '应是绿肥红瘦。'])
    expect(verseGroups('转朱阁，低绮户，照无眠。不应有恨，')).toEqual(['转朱阁，低绮户，照无眠。', '不应有恨，'])
    expect(verseGroups('大江东去，浪淘尽，千古风流人物。')).toEqual(['大江东去，', '浪淘尽，千古风流人物。'])
  })

  it('"谁怕？"自成一句，和后一句合并', () => {
    expect(poem('定风波')).toEqual([
      ['莫听穿林打叶声，', '何妨吟啸且徐行。', '竹杖芒鞋轻胜马，', '谁怕？一蓑烟雨任平生。'],
      ['料峭春风吹酒醒，', '微冷，山头斜照却相迎。', '回首向来萧瑟处，', '归去，也无风雨也无晴。'],
    ])
  })

  it('顿号不分组', () => {
    expect(poem('青玉案·元夕')[0]).toContain('更吹落、星如雨。')
  })

  it('除了"知否"这样的，每组至少 4 个字，而且一个字也不丢', () => {
    for (const { title, paragraphs } of zh.poems) {
      for (const [text] of paragraphs) {
        const groups = verseGroups(text!)
        expect(groups.join(''), title).toBe(text)
        for (const group of groups) expect(group.replaceAll(/\P{L}/gu, '').length, group).toBeGreaterThanOrEqual(4)
      }
    }
  })

  it('整段都很短，或者没有标点', () => {
    expect(verseGroups('好。')).toEqual(['好。'])
    expect(verseGroups('床前明月光，好？')).toEqual(['床前明月光，好？'])
    expect(verseGroups('床前明月光')).toEqual(['床前明月光'])
    expect(verseGroups('')).toEqual([])
  })
})
