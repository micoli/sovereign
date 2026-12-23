const NAMES = { A: 'Laqué', B: 'Sérigraphie' }

export function mountSwitcher(current: 'A' | 'B') {
  if (!import.meta.env.DEV) return
  const swap = () => location.assign(`?variant=${current === 'A' ? 'B' : 'A'}`)
  const bar = document.createElement('button')
  bar.className = 'proto-switcher'
  bar.textContent = `‹ ${current} · ${NAMES[current]} ›`
  bar.addEventListener('click', swap)
  addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') swap()
  })
  document.body.append(bar)
}
