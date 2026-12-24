export interface Scenario {
  id: string
  title: string
  /** 用哪种输入法 */
  ime: '拼音' | '英文'
  steps: string[]
  /** 正常情况下最后得到的文字。不写表示结果不固定。 */
  expected?: string
  /** 开始时放一个占位字符，用来测试退格 */
  sentinel?: boolean
  /** 每次选字完成后清空 textarea，和练习页打算用的做法一样 */
  resetAfterCommit?: boolean
}

export const scenarios: Scenario[] = [
  {
    id: 'phrase',
    title: '打一个词',
    ime: '拼音',
    steps: ['输入 nihao', '按空格选"你好"'],
    expected: '你好',
  },
  {
    id: 'number-key',
    title: '用数字键选字',
    ime: '拼音',
    steps: ['输入 xin', '按数字键 2，选哪个字都可以'],
  },
  {
    id: 'mouse',
    title: '用鼠标选字',
    ime: '拼音',
    steps: ['输入 xing', '用鼠标点候选框里的任意一个字'],
  },
  {
    id: 'whole-line',
    title: '一次打完一句',
    ime: '拼音',
    steps: ['连续输入 chuangqianmingyueguang，中间不要停下来选字', '按空格'],
    expected: '床前明月光',
  },
  {
    id: 'partial',
    title: '一句分几次选',
    ime: '拼音',
    steps: [
      '连续输入 chuangqianmingyueguang',
      '先在候选框里只选一个"床"字',
      '再把剩下的选完',
    ],
    expected: '床前明月光',
  },
  {
    id: 'punctuation',
    title: '标点',
    ime: '拼音',
    steps: [
      '输入 nihao，不要选字，直接按逗号',
      '再依次打出 。？！；：',
      '再打出左引号、右引号、破折号、省略号',
    ],
    expected: '你好，。？！；：“”——……',
  },
  {
    id: 'edit-pinyin',
    title: '拼到一半退格',
    ime: '拼音',
    steps: ['输入 nihap', '按一次退格，删掉 p', '输入 o', '按空格选"你好"'],
    expected: '你好',
  },
  {
    id: 'cancel',
    title: '取消拼写',
    ime: '拼音',
    steps: ['输入 nihao，按 Esc 取消', '再输入 ni，用退格把两个字母都删掉'],
    expected: '',
  },
  {
    id: 'enter-letters',
    title: '用回车打出字母',
    ime: '拼音',
    steps: ['输入 nihao', '按回车，不选字'],
    expected: 'nihao',
  },
  {
    id: 'backspace-empty',
    title: '没有字时退格',
    ime: '拼音',
    steps: ['先按两次退格', '输入 nihao，按空格', '再按三次退格'],
    expected: '',
    sentinel: true,
  },
  {
    id: 'fast',
    title: '连续快打',
    ime: '拼音',
    steps: [
      '用你最快的速度打：春眠不觉晓，处处闻啼鸟。',
      '两三个字选一次，中间不要停',
      '打错了也不用改',
    ],
    expected: '春眠不觉晓，处处闻啼鸟。',
    sentinel: true,
    resetAfterCommit: true,
  },
  {
    id: 'switch-window',
    title: '拼到一半切换窗口',
    ime: '拼音',
    steps: ['输入 nihao，不要选字', '按 Cmd+Tab 切到别的窗口', '再切回来，如果字母还在，就按空格'],
  },
  {
    id: 'wrong-ime',
    title: '忘了切换输入法',
    ime: '英文',
    steps: ['先切换到英文输入', '输入 nihao，再按空格'],
    expected: 'nihao ',
  },
  {
    id: 'english',
    title: '英文和标点',
    ime: '英文',
    steps: [`用英文输入打：Don't say "no" -- it's 5 o'clock.`, '句号后面按两次空格'],
    sentinel: true,
    resetAfterCommit: true,
  },
]
