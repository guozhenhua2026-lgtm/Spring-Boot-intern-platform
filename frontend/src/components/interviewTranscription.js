// One recognizer per answer. The model stays warm until the candidate leaves the call.
export function createInterviewTranscriber() {
  let model
  let disposed = false

  async function transcribe(blob, onText, onStatus) {
    if (!model?.ready) {
      onStatus('正在加载本地中文语音模型…')
      const { Model } = await import('vosk-browser')
      if (disposed) return
      model = new Model(new URL(import.meta.env.BASE_URL + 'speech/zh-cn-0.22.tar.gz', location.origin).href, -1)
      await waitFor(model, ['load'], () => {}, 90000).then(message => {
        if (!message.result) throw new Error('模型加载失败')
      })
    }
    if (disposed) return
    onStatus('正在识别本轮回答…')
    const decoder = new OfflineAudioContext(1, 1, 16000)
    const decoded = await decoder.decodeAudioData(await blob.arrayBuffer())
    if (disposed) return
    const samples = decoded.getChannelData(0)
    const recognizer = new model.KaldiRecognizer(decoded.sampleRate)
    let committed = ''
    try {
      for (let offset = 0; offset < samples.length && !disposed; offset += 8000) {
        const message = await waitFor(recognizer, ['result', 'partialresult'], () =>
          recognizer.acceptWaveformFloat(samples.slice(offset, offset + 8000), decoded.sampleRate))
        if (message.event === 'result') committed += clean(message.result.text)
        onText(committed + clean(message.result.partial))
      }
      if (!disposed) {
        const final = await waitFor(recognizer, ['result'], () => recognizer.retrieveFinalResult())
        onText(committed + clean(final.result.text))
      }
    } finally {
      if (!disposed) recognizer.remove()
    }
  }

  let cancelWait
  function waitFor(target, events, send, timeout = 15000) {
    return new Promise((resolve, reject) => {
      const complete = event => {
        clearTimeout(timer)
        for (const name of [...events, 'error']) target.removeEventListener(name, complete)
        cancelWait = undefined
        if (!event || event.type === 'error') reject(new Error('语音识别中断'))
        else resolve(event.detail)
      }
      const timer = setTimeout(complete, timeout)
      cancelWait = complete
      for (const name of [...events, 'error']) target.addEventListener(name, complete)
      send()
    })
  }
  function dispose() {
    disposed = true
    cancelWait?.()
    model?.terminate()
  }
  return { transcribe, dispose }
}

function clean(text = '') {
  return text.trim().replace(/(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g, '')
}
