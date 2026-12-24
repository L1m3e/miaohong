import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { textButton } from '../components/buttonStyles'
import { parseBackup } from '../core/backup'
import { formatDateTime } from '../practice/format'
import { backupStatus, exportBackup, importBackup } from '../store/backup'
import { useLive } from '../store/db'

const reasons = {
  'not-backup': '这不是描红导出的文件，什么都没有导入。',
  'too-new': '这个文件来自更新版本的描红。请刷新页面，再导入一次。',
}

async function importFile(file: File): Promise<string> {
  const parsed = parseBackup(await file.text())
  if (!parsed.ok) return reasons[parsed.reason]
  const { backup, broken } = parsed
  const added = await importBackup(backup)
  const skipped = backup.texts.length + backup.results.length - added.texts - added.results
  return [
    `导入了 ${added.texts} 篇文本和 ${added.results} 轮成绩。`,
    skipped > 0 && `${skipped} 条这里已经有了，保持原样。`,
    broken > 0 && `${broken} 条格式不对，没有导入。`,
  ]
    .filter(Boolean)
    .join('')
}

export function BackupPanel() {
  const status = useLive(backupStatus)
  const [message, setMessage] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const { hash } = useLocation()

  // 网址用了 hash 路由，浏览器不会自己滚动到 #backup
  useEffect(() => {
    if (hash === '#backup') sectionRef.current!.scrollIntoView()
  }, [hash])

  const run = async (action: () => Promise<string>) => {
    try {
      setMessage(await action())
    } catch {
      setMessage('没有成功，浏览器可能不允许这个网站保存数据，或者空间不够了。')
    }
  }

  return (
    <section ref={sectionRef} id="backup" className="mt-16 border-t border-rule pt-10 pb-20">
      <h2 className="font-hanzi text-2xl font-medium">备份</h2>
      <p className="mt-4 max-w-[42em] leading-relaxed text-muted">
        成绩、文本和设置只存在这个浏览器里。清除浏览数据或者换电脑，它们就没有了。Safari
        还可能清掉一个星期没有打开过的网站的数据。所以最好隔一段时间导出一次。
      </p>
      {status !== undefined && status !== 'failed' && (
        <p className="mt-4 tabular-nums" data-testid="backup-status">
          {status.lastExportAt === null ? '还没有导出过。' : `上次备份：${formatDateTime(status.lastExportAt)}。`}
          {status.results + status.texts > 0
            ? `有 ${status.texts} 篇文本和 ${status.results} 轮成绩还没有备份。`
            : status.lastExportAt !== null && '之后没有新的内容。'}
        </p>
      )}
      <div className="mt-5 flex gap-8">
        <button
          type="button"
          className={textButton}
          onClick={() =>
            void run(async () => {
              await exportBackup()
              return '已经导出，文件在浏览器的下载文件夹里。'
            })
          }
        >
          导出备份
        </button>
        <button type="button" className={textButton} onClick={() => fileRef.current!.click()}>
          导入备份
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="选择备份文件"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void run(() => importFile(file))
          }}
        />
      </div>
      <output className="mt-4 block min-h-6">{message}</output>
    </section>
  )
}
