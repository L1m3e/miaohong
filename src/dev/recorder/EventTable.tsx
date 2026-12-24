import type { RecordedEvent } from '../../input/recording'
import { SENTINEL } from '../../input/textarea'

/** 让占位字符和空格在表格里看得见 */
const visible = (text: string) => text.replaceAll(SENTINEL, '◌').replaceAll(' ', '␣')

const columns = ['毫秒', '事件', 'inputType 或按键', 'data', '拼写中', 'textarea 的内容']

export function EventTable({ events }: { events: RecordedEvent[] }) {
  return (
    <div className="mt-10 overflow-x-auto">
      <table className="w-full text-left text-[13px] tabular-nums">
        <caption className="pb-3 text-left text-muted">
          事件，按触发的先后排列。◌ 是占位字符，␣ 是空格。
        </caption>
        <thead>
          <tr className="border-b border-rule text-muted">
            {columns.map((column) => (
              <th key={column} scope="col" className="py-2 pr-4 font-normal whitespace-nowrap">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((event, index) => (
            // 事件只会加在最后，用序号当 key 没有问题
            // oxlint-disable-next-line react/no-array-index-key
            <tr key={index} className="border-b border-rule/60 align-top">
              <td className="py-1 pr-4">{event.t}</td>
              <td className="py-1 pr-4">{event.type}</td>
              <td className="py-1 pr-4">
                {event.inputType ?? (event.key && `${visible(event.key)}（${event.keyCode}）`)}
              </td>
              <td className="py-1 pr-4">{event.data === null ? 'null' : event.data && visible(event.data)}</td>
              <td className="py-1 pr-4">{event.composing && '是'}</td>
              <td className="py-1 break-all">{visible(event.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
