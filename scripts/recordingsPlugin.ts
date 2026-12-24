import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage } from 'node:http'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import type { Recording, RecordingFile } from '../src/input/recording.ts'

const maxBytes = 2_000_000

/** 地址是 /浏览器 或 /浏览器/项目。名字会用作文件名，所以只接受固定的写法。 */
export function parsePath(url: string): { browser: string; id?: string } | null {
  const match = /^\/(chrome|safari|other)(?:\/([a-z]+(?:-[a-z]+)*))?$/.exec(url)
  return match ? { browser: match[1]!, id: match[2] } : null
}

export function isRecording(value: unknown): value is Recording {
  if (typeof value !== 'object' || value === null) return false
  const { text, events } = value as Partial<Recording>
  return (
    typeof text === 'string' &&
    Array.isArray(events) &&
    events.length > 0 &&
    events.every((event) => typeof event?.t === 'number' && typeof event.type === 'string')
  )
}

/** 每个事件占一行，这样重录以后 git diff 看得清。 */
export function formatFile({ userAgent, recordings }: RecordingFile): string {
  const items = Object.entries(recordings).map(([id, { text, events }]) => {
    const lines = events.map((event) => `        ${JSON.stringify(event)}`).join(',\n')
    return `    ${JSON.stringify(id)}: {\n      "text": ${JSON.stringify(text)},\n      "events": [\n${lines}\n      ]\n    }`
  })
  return `{\n  "userAgent": ${JSON.stringify(userAgent)},\n  "recordings": {\n${items.join(',\n')}\n  }\n}\n`
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > maxBytes) throw new Error('录制内容太大')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function readFile(file: string): RecordingFile | null {
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as RecordingFile) : null
}

async function handle(directory: string, request: IncomingMessage): Promise<[status: number, body: string]> {
  const path = parsePath(request.url ?? '')
  if (!path) return [404, '没有这个地址']
  const file = join(directory, `${path.browser}.json`)

  if (request.method === 'GET') return [200, JSON.stringify(Object.keys(readFile(file)?.recordings ?? {}))]
  if (request.method !== 'POST' || !path.id) return [405, '不支持的操作']

  // 别的网站也能向 localhost 发请求，所以只接受录制页自己发来的
  if (request.headers.origin !== `http://${request.headers.host}`) return [403, '来源不对']
  const recording: unknown = JSON.parse(await readBody(request))
  if (!isRecording(recording)) return [400, '格式不对']

  mkdirSync(directory, { recursive: true })
  const userAgent = request.headers['user-agent'] ?? ''
  const recordings = { ...readFile(file)?.recordings, [path.id]: recording }
  writeFileSync(file, formatFile({ userAgent, recordings }))
  return [200, '{}']
}

/** 开发服务器上的保存接口：录制页把结果直接写进 src/input/recordings/。 */
export function recordingsPlugin(): Plugin {
  return {
    name: 'recordings',
    apply: 'serve',
    configureServer(server) {
      const directory = join(server.config.root, 'src/input/recordings')
      server.middlewares.use('/__recordings', (request, response) => {
        void handle(directory, request)
          .catch((error: unknown): [number, string] => [500, error instanceof Error ? error.message : String(error)])
          .then(([status, body]) => {
            response.statusCode = status
            response.setHeader('Content-Type', 'application/json; charset=utf-8')
            response.end(body)
          })
      })
    },
  }
}
