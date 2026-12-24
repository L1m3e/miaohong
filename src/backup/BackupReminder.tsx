import { Link } from 'react-router'
import { backupStatus } from '../store/backup'
import { useLive } from '../store/db'

/** 没备份的成绩有 20 轮，或者没备份的文本达到 minTexts 篇时，安静地提醒一行 */
export function BackupReminder({ minTexts = Infinity }: { minTexts?: number }) {
  const status = useLive(backupStatus)
  if (status === undefined || status === 'failed') return null
  const { results, texts } = status
  if (texts < minTexts && results < 20) return null
  const unsaved = [texts > 0 && `${texts} 篇文本`, results > 0 && `${results} 轮成绩`].filter(Boolean).join('和 ')
  return (
    <p className="mb-6 text-[15px] text-muted" data-testid="backup-reminder">
      有 {unsaved}还没有备份，它们只存在这个浏览器里。
      <Link to="/history#backup" className="border-b border-rule text-ink hover:border-ink">
        去备份
      </Link>
    </p>
  )
}
