// Every sound effect is computed here from oscillators and noise: no audio file ships with the game, so nothing can be protected.
const SAMPLE_RATE = 22050

export interface Voice {
  // Hz at the start and at the end of the sound.
  from: number
  to: number
  seconds: number
  wave: 'sine' | 'square' | 'noise'
  gain: number
  // Share of the duration spent fading in, the rest decays to silence.
  attack?: number
}

const sample = (voice: Voice, index: number, state: { phase: number; held: number }) => {
  const t = index / (voice.seconds * SAMPLE_RATE)
  const frequency = voice.from + (voice.to - voice.from) * t
  state.phase += (2 * Math.PI * frequency) / SAMPLE_RATE
  const attack = voice.attack ?? 0.05
  const envelope = t < attack ? t / attack : (1 - t) / (1 - attack)
  if (voice.wave === 'noise') {
    // A small deterministic generator keeps the sound identical on every machine.
    state.held = (state.held * 1664525 + 1013904223) >>> 0
    return (state.held / 2 ** 31 - 1) * envelope * voice.gain
  }
  const raw = Math.sin(state.phase)
  return (voice.wave === 'square' ? Math.sign(raw) * 0.6 : raw) * envelope * voice.gain
}

export const renderPcm = (voices: readonly Voice[]) => {
  const length = Math.ceil(Math.max(...voices.map((voice) => voice.seconds)) * SAMPLE_RATE)
  const pcm = new Int16Array(length)
  for (const voice of voices) {
    const state = { phase: 0, held: 12345 }
    const count = Math.ceil(voice.seconds * SAMPLE_RATE)
    for (let i = 0; i < count; i++) pcm[i] = Math.max(-32768, Math.min(32767, pcm[i]! + sample(voice, i, state) * 32767))
  }
  return pcm
}

const writeText = (view: DataView, offset: number, text: string) => {
  for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
}

export const encodeWav = (pcm: Int16Array) => {
  const buffer = new ArrayBuffer(44 + pcm.length * 2)
  const view = new DataView(buffer)
  writeText(view, 0, 'RIFF')
  view.setUint32(4, 36 + pcm.length * 2, true)
  writeText(view, 8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, SAMPLE_RATE, true)
  view.setUint32(28, SAMPLE_RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeText(view, 36, 'data')
  view.setUint32(40, pcm.length * 2, true)
  for (let index = 0; index < pcm.length; index++) view.setInt16(44 + index * 2, pcm[index]!, true)
  return new Uint8Array(buffer)
}

export const wavDataUri = (voices: readonly Voice[]) => {
  const bytes = encodeWav(renderPcm(voices))
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return `data:audio/wav;base64,${btoa(binary)}`
}
