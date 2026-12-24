import type { Recording } from '../../input/recording'

/** 从 userAgent 判断浏览器。录制文件按这个名字保存。 */
export function browserName(userAgent: string): 'chrome' | 'safari' | 'other' {
  if (/Electron|Edg|OPR|Firefox/.test(userAgent)) return 'other'
  if (/Chrome\//.test(userAgent)) return 'chrome'
  if (/Version\/.*Safari\//.test(userAgent)) return 'safari'
  return 'other'
}

const endpoint = `/__recordings/${browserName(navigator.userAgent)}`

export async function fetchRecordedIds(): Promise<string[]> {
  const response = await fetch(endpoint)
  if (!response.ok) throw new Error(await response.text())
  return (await response.json()) as string[]
}

export async function saveRecording(id: string, recording: Recording): Promise<void> {
  const response = await fetch(`${endpoint}/${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(recording),
  })
  if (!response.ok) throw new Error(await response.text())
}
