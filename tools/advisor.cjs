// Only a validated monthly snapshot is passed to the local tutor.
const limits = {
  health: 10,
  education: 10,
  police: 10,
  fire: 10,
  transit: 10,
  roads: 10,
  power: 100,
  water: 100,
  fuel: 100,
  tax: 20,
  crime: 100,
  bets: 1,
  border: 1,
}
const measurements = [
  'approval',
  'economy',
  'tourists',
  'demand',
  'roads',
  'commute',
  'life',
  'literacy',
  'robbery',
  'murder',
  'blackouts',
  'response',
  'water',
  'fuel',
]
function validSnapshot(s) {
  return (
    ['es', 'en'].includes(s?.lang) &&
    Number.isSafeInteger(s.month) &&
    s.month > 0 &&
    Number.isFinite(s.net) &&
    Math.abs(s.net) < 150 &&
    Object.entries(limits).every(
      ([k, max]) =>
        Number.isInteger(s.settings?.[k]) &&
        s.settings[k] >= (k === 'tax' ? 4 : 0) &&
        s.settings[k] <= max
    ) &&
    [s.scores, s.next].every((row) =>
      measurements.every((k) => Number.isFinite(row?.[k]) && row[k] >= 0 && row[k] <= 32000)
    )
  )
}
async function advise(input, send = fetch) {
  if (!validSnapshot(input)) throw Error('Invalid city data')
  const { lang, month, settings, scores, next, net } = input
  const pick = (obj, keys) => Object.fromEntries(keys.map((k) => [k, obj[k]]))
  const facts = {
    month,
    monthlyBalance: net,
    policies: pick(settings, Object.keys(limits)),
    current: pick(scores, measurements),
    forecast: pick(next, measurements),
  }
  const response = await send('http://127.0.0.1:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(55000),
    body: JSON.stringify({
      model: 'qwen2.5:1.5b',
      stream: false,
      options: { temperature: 0.2, num_predict: 160 },
      messages: [
        {
          role: 'system',
          content:
            'Explain this fictional city game in ' +
            (lang === 'es' ? 'Spanish' : 'English') +
            '. In two short sentences compare one current and forecast value and propose one change to test. Health, education, police, fire, transit and roads are monthly millions. Utilities, crime tolerance and tax are percentages. Betting and borders are switches. Tourism follows city quality. Do not claim real statistics or give real-world advice.',
        },
        { role: 'user', content: JSON.stringify(facts) },
      ],
    }),
  })
  if (!response.ok) throw Error('Ollama unavailable')
  const text = (await response.json()).message?.content
  if (typeof text !== 'string' || !text.trim()) throw Error('Empty answer')
  return text.trim().slice(0, 700)
}
module.exports = { validSnapshot, advise }
