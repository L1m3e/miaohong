import { describe, expect, it } from 'vitest'
import { applyReadings, defaultTitle, guessForm, moveReadings, tidyText } from './ownText'
import { ownTextRound } from './round'
import { groupText } from './sentences'

describe('整理文字', () => {
  it('换行、空行和看不见的字符', () => {
    expect(tidyText('\uFEFF 　第一段。\u200B\r\n\r\n\r\n\r\n　　第二段。 \r第三段。\n', 'zh-prose')).toBe('第一段。\n\n第二段。\n第三段。')
  })

  it('英文：弯引号、不间断空格、省略号、长横线、全角标点', () => {
    expect(tidyText('“It’s\u00A0fine,”  she said… Yes — really，5–6 ﬁsh.', 'en')).toBe(`"It's fine," she said... Yes - really,5-6 fish.`)
  })

  it('英文一句话中间的换行接起来，标题和新的一段不接', () => {
    expect(tidyText('Global warming\nMany people believe that\nthe planet is\r\nwarming.\nthis is new', 'en')).toBe(
      'Global warming\nMany people believe that the planet is warming.\nthis is new',
    )
  })

  it('中文：保留弯引号，去掉汉字和标点旁边的空格，保留英文单词之间的空格', () => {
    expect(tidyText('他 说：“你 好……” 我在 2024 年用 VS Code 。', 'zh-prose')).toBe('他说：“你好……”我在2024年用VS Code。')
  })

  it('整理过的再整理一次，不会变', () => {
    for (const form of ['zh-prose', 'en'] as const) {
      const once = tidyText('“A”\u00A0 b —  c…\n\n\n d 你　好', form)
      expect(tidyText(once, form)).toBe(once)
    }
  })
})

it.each([
  ['The train was late.', 'en'],
  ['The word 你好 means hello in Chinese.', 'en'],
  ['床前明月光，疑是地上霜。\n举头望明月，低头思故乡。', 'zh-verse'],
  ['君不见黄河之水天上来，奔流到海不复回。', 'zh-verse'],
  ['清晨的风很轻，山上的树林里安静得一点声音都没有。', 'zh-prose'],
  ['他说：“走吧。”', 'zh-prose'],
  ['我们用 React 写了一个小网站。', 'zh-prose'],
] as const)('猜类型：%s', (raw, form) => expect(guessForm(raw)).toBe(form))

it('没写标题时用第一个分句', () => {
  expect(defaultTitle('朝辞白帝彩云间，千里江陵一日还。')).toBe('朝辞白帝彩云间')
  expect(defaultTitle('It cost 3.50 pounds. Not bad.')).toBe('It cost 3.50 pounds')
  expect(defaultTitle('静夜思\n床前明月光')).toBe('静夜思')
  expect(defaultTitle('The morning train to London was late.')).toBe('The morning train to Lon…')
})

describe('分组', () => {
  it('中文文章：一句一组，后引号跟着前一句，每行是一段', () => {
    expect(groupText('他问：“走吗？”我说：“好！”\n雪停了，天晴了。没有句号', 'zh-prose')).toEqual({
      groups: ['他问：“走吗？”', '我说：“好！”', '雪停了，天晴了。', '没有句号'],
      paragraphStarts: [0, 2],
    })
  })

  it('诗词：按逗号分，空行才是新的一段', () => {
    expect(groupText('床前明月光，\n疑是地上霜。\n\n谁怕？一蓑烟雨任平生。', 'zh-verse')).toEqual({
      groups: ['床前明月光，', '疑是地上霜。', '谁怕？一蓑烟雨任平生。'],
      paragraphStarts: [0, 2],
    })
  })

  it('英文：缩写和名字的首字母不断开，引号里的问句后面是小写也不断开', () => {
    expect(
      groupText('Mr. Smith met J. K. Rowling. "Really?" he asked. So did I. It cost 3.50 pounds! (Yes.) 2024 was good', 'en').groups,
    ).toEqual(['Mr. Smith met J. K. Rowling.', '"Really?" he asked.', 'So did I.', 'It cost 3.50 pounds!', '(Yes.)', '2024 was good'])
  })

  it('除了换行和组之间的空格，一个字也不丢', () => {
    const content = 'A b. C d?\n\n"E!" F.G H'
    expect(groupText(content, 'en').groups.join('')).toBe('A b.C d?"E!"F.G H')
  })
})

describe('手动改的拼音', () => {
  const before = '朝辞白帝彩云间，千里江陵一日还。'
  const readings = { 0: 'zhāo', 13: 'huán' }

  it('盖在自动标的拼音上，不数标点', () => {
    expect(applyReadings([...'朝，还'], ['cháo', '', 'hái'], { 1: 'huán' })).toEqual(['cháo', '', 'huán'])
  })

  it('改了别的地方，跟着字走', () => {
    expect(moveReadings(before, before, readings)).toBe(readings)
    expect(moveReadings(before, '李白\n朝辞白帝彩云间，千里江陵一日还！', readings)).toEqual({ 2: 'zhāo', 15: 'huán' })
    expect(moveReadings(before, '朝辞白帝间，千里外江陵一日还。', readings)).toEqual({ 0: 'zhāo', 12: 'huán' })
  })

  it('同样的词有好几个时不会认错', () => {
    const twice = '单老师来了。单老师走了。'
    expect(moveReadings(twice, `今天${twice}`, { 5: 'shàn' })).toEqual({ 7: 'shàn' })
    expect(moveReadings(twice, `${twice}单老师又来了。`, { 0: 'shàn' })).toEqual({ 0: 'shàn' })
  })

  it('这个字删掉了，或者前后都改了，就去掉', () => {
    expect(moveReadings(before, '辞白帝彩云间，千里江陵一日还。', readings)).toEqual({ 12: 'huán' })
    expect(moveReadings(before, '今朝有酒今朝醉', readings)).toEqual({})
  })
})

it('自己的文本变成一轮：打完全文', () => {
  const base = { id: 'a', title: '标题', readings: { 0: 'zhāo' }, createdAt: 0, updatedAt: 0 }
  const zh = ownTextRound({ ...base, form: 'zh-prose', content: '第一句。第二句。\n第三句。' })
  expect(zh.text).toMatchObject({ language: 'zh', groupEnds: [4, 8, 12], paragraphStarts: [0, 2] })
  expect(zh).toMatchObject({ pinyin: null, readings: { 0: 'zhāo' }, kind: 'texts', title: '标题' })
  expect(ownTextRound({ ...base, form: 'en', content: 'One. Two.' })).toMatchObject({ pinyin: [], text: { language: 'en' } })
})
