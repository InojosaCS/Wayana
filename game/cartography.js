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
  const compact = s < 0.032 || H < 540
  const positions = []
  for (const [i, site] of issueSites.entries()) {
    const pin = $('mapPins').children[i]
    const [x, y] = projectMap(sites[site][1], sites[site][2])
    pin.hidden = x < 0 || y < 0 || x > W || y > H
    if (pin.hidden) continue
    pin.classList.toggle('smallPin', compact)
    // Offset labels from their anchors when the whole city fits on a phone.
    let u = clamp(x, 43, W - 43),
      v = clamp(y, 55, H - 30)
    if (hyp(u - px, v - py) < 46) v += 60
    if (W <= 1020 && u > W - 250 && v < 180) v = 180
    for (const [a, b] of positions) {
      if (Math.abs(u - a) < (compact ? 65 : 87) && Math.abs(v - b) < (compact ? 53 : 74))
        v = b + (v >= b ? 1 : -1) * (compact ? 57 : 78)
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
    reserve(u, v - 16, compact ? 70 : 92, compact ? 62 : 86)
    positions.push([u, v])
  }
}
