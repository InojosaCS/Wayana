// Label priority and service pin placement for the aerial camera.
const placeOrder = [
  'airport',
  'park',
  'health',
  'market',
  'hotel',
  'culture',
  'school',
  'food',
  'civic',
  'building',
  'shop',
]
const sortedPlaces = landmarks
  .filter((p) => p[3] !== 'district')
  .sort((a, b) => placeOrder.indexOf(a[3]) - placeOrder.indexOf(b[3]))
const districts = landmarks.filter((p) => p[3] === 'district')
function positionIssues(c, reserve, px, py, W, H, s) {
  const compact = s < 0.032 || W < 650 || H < 540
  const positions = []
  for (const [i, site] of issueSites.entries()) {
    const pin = $('mapPins').children[i]
    const [x, y] = projectMap(sites[site][1], sites[site][2])
    pin.hidden = x < 0 || y < 0 || x > W || y > H
    if (pin.hidden) continue
    pin.classList.toggle('smallPin', compact)
    // Offset labels from their anchors when the whole city fits on a phone.
    const margin = compact ? 46 : 92
    let u = clamp(x, margin, W - margin)
    const spacing = compact ? 72 : 83
    const phone = issueView && W <= 650 && H >= 580
    const high = phone ? 205 : W <= 1020 && u > W - 250 ? 186 : 62
    const low = H - (phone ? 188 : 46)
    const anchor = clamp(y, high, low)
    // The avatar is drawn above its ground point. Check its full footprint.
    // Among the free rows choose the one closest to the projected location.
    // All constraints have a top and bottom, so only their edges can win.
    let v = anchor,
      best = Infinity
    function consider(row) {
      const offset = Math.abs(row - anchor)
      if (offset >= best || row < high || row > low) return
      if (Math.abs(u - px) < margin + 34 && row > py - 110 && row < py + 57) return
      for (const [a, b] of positions)
        if (Math.abs(u - a) < margin * 2 && Math.abs(row - b) < spacing - 0.1) return
      best = offset
      v = row
    }
    function fitColumn() {
      consider(anchor)
      consider(py + 57)
      consider(py - 110)
      for (const [, row] of positions) {
        consider(row + spacing)
        consider(row - spacing)
      }
      consider(high)
      consider(low)
    }
    fitColumn()
    // On narrow phones the mayor can occupy an entire free row.
    // Try a neighbouring column before allowing a pin to cover the avatar.
    if (!Number.isFinite(best)) {
      const start = u
      for (const column of [margin, W - margin].sort((a, b) => Math.abs(a - x) - Math.abs(b - x))) {
        u = column
        fitColumn()
        if (Number.isFinite(best)) break
        u = start
      }
    }
    if (hyp(u - x, v - y) > 4) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.strokeStyle = '#36435099'
      c.lineWidth = 1.5
      c.stroke()
    }
    pin.style.left = u + 'px'
    pin.style.top = v + 'px'
    reserve(u, v - 16, margin * 2, spacing)
    positions.push([u, v])
  }
}
