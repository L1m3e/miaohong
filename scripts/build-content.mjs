// 从 data-src/ 生成 src/data/ 和多音字核对表。改了 data-src/ 以后运行 npm run content。
import { writeFileSync } from 'node:fs'
import { runnerImport } from 'vite'

const { module } = await runnerImport(new URL('./content/files.ts', import.meta.url).pathname)
for (const [path, content] of Object.entries(module.generatedFiles())) {
  writeFileSync(new URL(`../${path}`, import.meta.url), content)
  console.log(`${path}  ${(content.length / 1024).toFixed(0)} KB`)
}
