import { createText, type Language, type PracticeText } from '../core/practiceText'

/** 阶段 2 用的固定文本。阶段 4 会换成词库、句子和诗词。 */
export const sampleTexts: Record<Language, PracticeText> = {
  zh: createText('zh', [
    '床前明月光，',
    '疑是地上霜。',
    '举头望明月，',
    '低头思故乡。',
    '清晨的风很轻，山上的树林安静极了。',
    '他问：“你听见钟声了吗？”我点点头，继续往前走。',
  ]),
  en: createText('en', [
    'The morning train was late, so we walked along the river instead.',
    'Nobody minded: the water was calm, and the light was soft.',
    `"Let's do this again," she said, and we all agreed.`,
  ]),
}
