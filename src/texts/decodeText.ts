/** 读 .txt 文件。中文 Windows 上存的文件常常不是 UTF-8，而是 GBK；记事本还可能存成 UTF-16。 */
export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // gb18030 包含了 GBK 和 GB2312
    return new TextDecoder('gb18030').decode(bytes)
  }
}
