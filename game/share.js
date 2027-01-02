// Sends a picture through the phone's own share sheet, so it lands straight in
// a chat. Desktop browsers without one save the file and copy the link.
const share = (() => {
  const home = () =>
    document.querySelector('link[rel=canonical]')?.href ?? location.href.split(/[?#]/)[0]
  const t = (es, en) => (lang === 'es' ? es : en)
  const blobOf = (canvas) => new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.92))
  async function picture(canvas, { name, text, hash = '' }) {
    const blob = await blobOf(canvas)
    if (!blob) return
    const url = home() + hash
    const file = new File([blob], name + '.jpg', { type: 'image/jpeg' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        // Several chat apps drop `url` when a file comes along. Text survives.
        await navigator.share({ files: [file], text: text + '\n' + url })
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    try {
      await navigator.clipboard.writeText(text + '\n' + url)
      notice(t('Foto guardada · Enlace copiado', 'Photo saved · Link copied'))
    } catch {
      notice(t('Foto guardada', 'Photo saved'))
    }
  }
  // Map data and imagery licences ask for credit on every picture.
  function credit(canvas, aerial = false) {
    const c = canvas.getContext('2d')
    const line =
      '© OpenStreetMap contributors' +
      (aerial
        ? '   ·   Contains modified Copernicus Sentinel data 2024 · Google Open Buildings v1 & v3 · Sentinel-2 2017–26'
        : '')
    const size = Math.max(11, Math.round(canvas.width / 115))
    c.font = size + 'px Arial'
    c.fillStyle = '#0c2033af'
    c.fillRect(
      0,
      canvas.height - size * 2,
      Math.min(canvas.width, c.measureText(line).width + 24),
      size * 2
    )
    c.fillStyle = '#fff'
    c.textAlign = 'left'
    c.fillText(line, 10, canvas.height - size * 0.6, canvas.width - 20)
  }
  return { picture, credit }
})()
