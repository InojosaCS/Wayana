// Minify classic scripts one chunk at a time. Keep all global bindings intact,
// since later scripts and the HTML click handlers call them by name.
const { minify } = require('terser')
const fs = require('node:fs')
const source = fs.readFileSync(0, 'utf8')
minify(source, {
  ecma: 2020,
  compress: false,
  mangle: { toplevel: false },
  format: { comments: /^!|@license|@preserve|©|ODbL|CDLA/ },
})
  .then(({ code }) => process.stdout.write(code))
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
