// Passengers talk during the drive and react to it. Lines are [es, en], in the
// order of `yummyRoute.clients`. Everyone here is invented.
const rideLines = [
  [
    ['A Orinokia, porfa. Solo voy a comprar pan.', 'Orinokia, please. I am only buying bread.'],
    ['Bueno, pan y un helado.', 'Well, bread and an ice cream.'],
  ],
  [
    ['Yo estudié en el Loyola. Ya me sudan las manos.', 'I went to Loyola. My palms are sweating.'],
    ['Si ves al director, acelera.', 'If you see the principal, speed up.'],
  ],
  [
    ['Salgo de un parcial. No preguntes.', 'I just had an exam. Do not ask.'],
    [
      'En el Ítalo hay parrilla. Para eso sí estudié.',
      'There is a barbecue at El Ítalo. That I prepared for.',
    ],
  ],
  [
    ['¡Llegaste! Ya iba a pedir un mototaxi.', 'You made it! I was about to call a motorbike.'],
    ['Me gusta tu carro. Huele a tres carreritas.', 'I like your car. It smells like three fares.'],
  ],
]
const rideShocks = [
  ['¡Mosca, chamo!', 'Watch it, man!'],
  ['¡Yo quiero llegar vivo!', 'I want to get there alive!'],
  ['Mi mamá me dijo que agarrara el bus.', 'My mum told me to take the bus.'],
  ['Te voy a poner tres estrellas. Con cariño.', 'I am giving you three stars. With love.'],
]
const rideThrills = [
  ['¿Vamos a despegar?', 'Are we taking off?'],
  ['¡Dale, que no viene nadie!', 'Go on, the road is clear!'],
]
// Chooses what the passenger says next, or nothing. `progress` runs from 0 to 1
// over the leg, `bumps` only grows, and the pace is in metres per second.
function rideTalk(client, bumps) {
  let said = 0,
    quiet = 1.2,
    shocks = 0,
    thrilled = false
  return (dt, { progress, pace, bumps: now }) => {
    quiet -= dt
    if (now > bumps) {
      bumps = now
      // A scrape along a wall counts as one scare.
      if (quiet > 2.5 && shocks) return null
      quiet = 4.5
      return rideShocks[(client + shocks++) % rideShocks.length]
    }
    if (quiet > 0) return null
    if (said < rideLines[client].length && progress >= [0.04, 0.5][said]) {
      quiet = 5
      return rideLines[client][said++]
    }
    if (!thrilled && pace > 34) {
      thrilled = true
      quiet = 5
      return rideThrills[client % rideThrills.length]
    }
    return null
  }
}
// Three stars for a clean run, never fewer than one for finishing.
const rideStars = (bumps) => (bumps <= 1 ? 3 : bumps <= 5 ? 2 : 1)
if (typeof module === 'object') module.exports = { rideTalk, rideStars, rideLines, rideShocks }
