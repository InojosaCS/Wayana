// Decode once after all authoring layers. Each entry contains a zero-based
// gap from the preceding index and a height in half metres. Positions and
// collision polygons never change. See tools/city_heights.py for eligibility.
function applyHeightCorrections(data, blocks) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  let offset = 0,
    index = -1,
    count = 0
  while (offset < data.length) {
    let gap = 0,
      scale = 1,
      digit
    do {
      digit = alphabet.indexOf(data[offset++])
      if (digit < 0 || scale > blocks.length) throw Error('Invalid building index')
      gap += (digit & 31) * scale
      scale *= 32
    } while (digit >= 32)
    index += gap + 1
    const height = alphabet.indexOf(data[offset++]) / 2
    if (!blocks[index] || height < 3 || height > 31) throw Error('Invalid building height')
    blocks[index][0] = height
    count++
  }
  return count
}
const adjustedHeightCount = applyHeightCorrections(heightCorrections, city.blocks)
// Doral Inn on Calle Neverí has a lobby and two upper levels. Use a
// 3.9 m lobby and two 3.3 m floors in both cameras. See docs/landmark-survey.md.
city.blocks[24779][0] = 10.5
// Two thin footprint remnants surround the mapped San Antonio and Amazonas
// towers on Las Américas. The photos show no second high-rise on either edge.
// Keep the existing collision line and use a low plinth in both cameras.
for (const id of [73844, 73758]) {
  city.blocks[id][0] = 0.84
  city.blocks[id].plinth = true
}
