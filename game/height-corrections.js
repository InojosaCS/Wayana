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
