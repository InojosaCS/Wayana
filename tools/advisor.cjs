// The model is a read-only tutor. Accept only numeric simulation data.
function validSnapshot(s) {
  return (
    ['es', 'en'].includes(s?.lang) &&
    Number.isSafeInteger(s.month) &&
    s.month > 0 &&
    Number.isSafeInteger(s.net) &&
    Math.abs(s.net) < 100 &&
    Array.isArray(s.choices) &&
    s.choices.length === 5 &&
    s.choices.every((n, i) => Number.isInteger(n) && n >= 0 && n <= (i < 3 ? 2 : 1)) &&
    [s.scores, s.next].every(
      (a) =>
        Array.isArray(a) &&
        a.length === 4 &&
        a.every((n) => Number.isInteger(n) && n >= 0 && n <= 100)
    )
  )
}
async function advise({ lang, month, choices, scores, next, net }, send = fetch) {
  const [tax, health, bus, casino, crime] = choices
  const facts = {
    month,
    taxPercent: [6, 10, 15][tax],
    hospital: health * 3,
    transit: bus * 2,
    betting: Boolean(casino),
    toleratingCrime: Boolean(crime),
    monthlyBalance: net,
    scores,
    next,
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
            'Teach a fictional city game in ' +
            (lang === 'es' ? 'Spanish' : 'English') +
            '. In 2 short sentences explain one forecast change and suggest testing one policy. Scores in order are health, mobility, safety, approval. Money in millions. Higher taxes raise income and lower approval. Hospital helps health. Transit helps mobility. Betting and crime increase revenue but hurt safety. Never give real-world instructions or claim real statistics.',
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
