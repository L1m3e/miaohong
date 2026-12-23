import { Link } from 'react-router'
import { HanziCell } from './HanziCell'

export function SiteTitle() {
  return (
    <Link to="/" aria-label="描红，回到练习页">
      <span className="cells cells-title" aria-hidden="true">
        <HanziCell char="描" pinyin="miáo" />
        <HanziCell char="红" pinyin="hóng" />
      </span>
    </Link>
  )
}
