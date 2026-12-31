// Save what is on the canvas, with the map credits the page shows printed in the corner.
export function print(source, credits, name) {
  const paper = document.createElement('canvas')
  paper.width = source.width
  paper.height = source.height
  const ink = paper.getContext('2d')
  ink.drawImage(source, 0, 0)
  // The same size on the picture as on the page.
  const unit = source.width / innerWidth,
    size = Math.max(10, Math.min(Math.round(10 * unit), Math.floor(paper.width / 26)))
  ink.font = `${size}px Arial, sans-serif`
  ink.textBaseline = 'middle'
  const lines = []
  let line = ''
  for (const word of credits.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ink.measureText(next).width > paper.width - size) {
      lines.push(line)
      line = word
    } else line = next
  }
  lines.push(line)
  const wide = Math.min(paper.width, Math.max(...lines.map((s) => ink.measureText(s).width)) + size)
  const height = size * (1.2 * lines.length + 0.5)
  ink.fillStyle = '#fffc'
  ink.fillRect(paper.width - wide, paper.height - height, wide, height)
  ink.fillStyle = '#142635'
  lines.forEach((s, i) =>
    ink.fillText(
      s,
      paper.width - wide + size / 2,
      paper.height - height + (0.85 + 1.2 * i) * size,
      Math.max(1, wide - size),
    ),
  )
  return new Promise((done) =>
    paper.toBlob((blob) => {
      if (!blob) return done(null)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = name
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      done(blob)
    }),
  )
}
export const filename = (...words) =>
  ['open-nyc', ...words]
    .filter(Boolean)
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f’']/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') + '.png'
