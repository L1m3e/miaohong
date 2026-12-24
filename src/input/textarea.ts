/**
 * 占位字符（零宽空格）。textarea 是空的时候按退格，浏览器不一定触发 input，
 * 所以里面始终留一个看不见的字符，让退格总有东西可以删。
 */
export const SENTINEL = '\u200B'

/** 关掉浏览器会自动改动文字的功能，否则打出来的不是用户按的内容。 */
export const plainTextareaProps = {
  autoCapitalize: 'off',
  autoComplete: 'off',
  autoCorrect: 'off',
  spellCheck: false,
  // macOS 的行内预测。React 的类型里还没有这个属性，浏览器认识。
  writingsuggestions: 'false',
}
