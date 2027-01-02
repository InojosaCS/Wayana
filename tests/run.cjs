// Runs the Node suites side by side. They share no state, and the two slowest
// take most of a minute when queued behind the others.
const { spawn } = require('node:child_process')
const { availableParallelism, cpus } = require('node:os')
const suites = [
  'residential-roads',
  'flight',
  'atlas',
  'traffic',
  'villa-latina',
  'term',
  'simulation',
  'policy',
  'pique',
  'language',
  'soundtrack',
  'preview',
  'players',
  'mesh-batch',
  'driving',
]
const queue = suites.slice()
let failed = false

function run(name) {
  const started = Date.now()
  return new Promise((resolve) => {
    let output = ''
    const child = spawn(process.execPath, [`tests/${name}.cjs`])
    child.stdout.on('data', (data) => (output += data))
    child.stderr.on('data', (data) => (output += data))
    child.on('close', (code) => {
      if (code) failed = true
      const seconds = ((Date.now() - started) / 1000).toFixed(1)
      console.log(`${code ? '✗' : '✓'} ${name} · ${seconds} s`)
      if (code) console.log(output)
      resolve()
    })
  })
}
async function worker() {
  while (queue.length) await run(queue.shift())
}
const lanes = Math.max(2, (availableParallelism?.() ?? cpus().length) - 1)
Promise.all(Array.from({ length: lanes }, worker)).then(() => process.exit(failed ? 1 : 0))
