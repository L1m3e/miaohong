import { execFileSync } from 'node:child_process'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vitest/config'
import { recordingsPlugin } from './scripts/recordingsPlugin.ts'

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

/** 版本号就是 commit 的短 hash。有没提交的改动时加上 -dirty。 */
function buildId(): string {
  try {
    const hash = git('rev-parse', '--short=8', 'HEAD')
    return git('status', '--porcelain') === '' ? hash : `${hash}-dirty`
  } catch {
    return 'unknown'
  }
}

/** 把版本号写进 index.html，页脚和发布脚本都从这里读。 */
function buildMeta(): Plugin {
  return {
    name: 'build-meta',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { name: 'build', content: buildId() }, injectTo: 'head' },
    ],
  }
}

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), buildMeta(), recordingsPlugin()],
  test: {
    include: ['{src,scripts}/**/*.test.ts'],
    environment: 'node',
  },
})
