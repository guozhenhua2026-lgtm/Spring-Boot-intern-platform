import request from './request'

// 公共请求拦截器走的是 axios，但 SSE 必须用 fetch：
// EventSource 发不了 POST，也带不了 token 头。
function parseEvent(raw, onEvent) {
  let name = 'message'
  const dataLines = []
  raw.split('\n').forEach((line) => {
    if (line.startsWith('event:')) {
      name = line.slice(6).trim()
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).replace(/^ /, ''))
    }
  })
  if (!dataLines.length) return
  try {
    onEvent(name, JSON.parse(dataLines.join('\n')))
  } catch {
    // 半截数据直接丢掉，下个事件会补上
  }
}

export const chatApi = {
  sessions: () => request.get('/chat/sessions'),
  messages: (id) => request.get(`/chat/sessions/${id}/messages`),
  remove: (id) => request.delete(`/chat/sessions/${id}`),

  async stream(payload, onEvent, signal) {
    const token = localStorage.getItem('token') || ''
    const resp = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload),
      signal
    })
    if (!resp.ok) {
      const detail = await resp.text().catch(() => '')
      throw new Error(detail || `请求失败 ${resp.status}`)
    }
    const reader = resp.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let index
      while ((index = buffer.indexOf('\n\n')) >= 0) {
        const raw = buffer.slice(0, index)
        buffer = buffer.slice(index + 2)
        if (raw.trim()) parseEvent(raw, onEvent)
      }
    }
  }
}
