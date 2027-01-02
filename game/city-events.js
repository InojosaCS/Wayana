// What the city says back. Every situation and person here is fictional.
// Order is part of the save format: append, never insert.
const cityEvents = () => {
  const t = (es, en) => (lang === 'es' ? es : en)
  return [
    [
      t('¡Llenazo en el Cachamay!', 'Packed stadium at Cachamay!'),
      t(
        'Juega la Vinotinto. Unare pide buses para volver del estadio. Alta Vista pide vigilancia a la salida. Solo hay personal para un turno.',
        'La Vinotinto is playing. Unare needs buses home. Alta Vista needs patrols near the exit. You can staff one shift.'
      ),
      [t('Buses a Unare', 'Buses to Unare'), -5, 'commute', -9, 'robbery', 6],
      [t('Patrullas en Alta Vista', 'Patrol Alta Vista'), -3, 'robbery', -18, 'commute', 4],
    ],
    [
      t('Lluvias en Alta Vista', 'Storm in Alta Vista'),
      t(
        'Se inundó el paso al hospital Uyapar. ¿Reparamos el paso o reservamos un canal para emergencias?',
        'The road to Uyapar hospital flooded. Repair the crossing or reserve an emergency lane?'
      ),
      [t('Reparar los drenajes', 'Repair drainage'), -9, 'roads', 15, 'commute', 3],
      [t('Dar prioridad a emergencias', 'Prioritize emergencies'), -2, 'response', -6, 'roads', -6],
    ],
    [
      t('Festival en La Llovizna', 'La Llovizna festival'),
      t(
        'La tarima está lista. ¿Entrada libre o preventa para turistas?',
        'The stage is set. Free admission or tourist passes?'
      ),
      [t('Abrir las puertas', 'Open the gates'), -7, 'approval', 4],
      [t('Vender pases', 'Sell passes'), 4, 'tourists', 1200],
    ],
    [
      t('Un apagón en Orinokia', 'Blackout at Orinokia'),
      t(
        'Los comercios cierran en plena quincena. ¿Alquilamos plantas de emergencia?',
        'Shops are closing on payday. Rent emergency generators?'
      ),
      [t('Alquilar plantas', 'Rent generators'), -5, 'blackouts', -5],
      [t('Esperar la reparación', 'Wait for repairs'), 0, 'economy', -6],
    ],
    [
      t('Un mono en el food court', 'A monkey in the food court'),
      t(
        'Se escapó del Cachamay, entró a Orinokia y se comió tres pizzas. Ya es tendencia.',
        'It left Cachamay park, walked into Orinokia and ate three pizzas. It is trending.'
      ),
      [t('Mandar a los bomberos', 'Send the firefighters'), -1, 'approval', 3, 'response', 1],
      [t('Declararlo visitante ilustre', 'Name it guest of honour'), 0, 'tourists', 900],
    ],
    [
      t('El hueco más famoso', 'The most famous pothole'),
      t(
        'Una chama le cantó cumpleaños a un hueco de la Atlántico. Dos millones de vistas.',
        'A girl sang happy birthday to a pothole on Atlántico Avenue. Two million views.'
      ),
      [t('Taparlo en vivo', 'Fill it on camera'), -3, 'roads', 8, 'approval', 2],
      [t('Mandar una torta', 'Send a cake'), 0, 'approval', 4, 'roads', -3],
    ],
    [
      t('El señor del semáforo', 'The traffic light man'),
      t(
        'El semáforo lleva un mes dañado. Un señor dirige el tráfico con una franela roja y todo el mundo le hace caso.',
        'The light has been out for a month. A man directs traffic with a red shirt and everyone obeys.'
      ),
      [t('Contratar al señor', 'Hire the man'), -1, 'approval', 3, 'commute', -3],
      [t('Arreglar el semáforo', 'Fix the light'), -5, 'commute', -9],
    ],
    [
      t('Bodegones por todas partes', 'Import shops everywhere'),
      t(
        'Abrieron nueve en una semana. Hay crema de maní en seis sabores y nadie sabe quién la compra.',
        'Nine opened in a week. There are six flavours of peanut butter and nobody knows who buys it.'
      ),
      [t('Cobrarles el impuesto', 'Collect the tax'), 6, 'economy', -3],
      [t('Armar una feria', 'Hold a fair'), -2, 'economy', 5, 'commute', 3],
    ],
    [
      t('Semana Santa en el río', 'Easter week at the river'),
      t(
        'Medio país viene a bañarse en el Caroní. Trajeron cava, corneta y sillas.',
        'Half the country is coming to swim in the Caroní. They brought coolers, speakers and chairs.'
      ),
      [t('Poner salvavidas', 'Hire lifeguards'), -4, 'tourists', 1700, 'approval', 2],
      [t('Cobrar estacionamiento', 'Charge for parking'), 5, 'approval', -3, 'commute', 3],
    ],
    [
      t('Se cayó la señal', 'The signal is down'),
      t(
        'Nadie tiene internet. La gente salió a la calle y descubrió que tiene vecinos.',
        'Nobody has internet. People went outside and found out they have neighbours.'
      ),
      [t('Reparar la antena', 'Repair the tower'), -5, 'economy', 5],
      [
        t('Noche de dominó en la plaza', 'Domino night in the square'),
        -1,
        'approval',
        4,
        'economy',
        -3,
      ],
    ],
    [
      t('La gran guerra de las hallacas', 'The great hallaca war'),
      t(
        'Villa Asia y Los Olivos juran que la suya es la mejor. Te pidieron que seas el juez.',
        'Villa Asia and Los Olivos each swear theirs is best. They want you to judge.'
      ),
      [t('Votar empate y repetir', 'Call a tie and eat again'), -2, 'approval', 5],
      [t('Hacer un festival', 'Turn it into a festival'), 3, 'tourists', 800, 'commute', 3],
    ],
    [
      t('Las perreras no salen', 'The pickup buses stop'),
      t(
        'Los choferes piden subir el pasaje. Las paradas están full desde las cinco de la mañana.',
        'Drivers want a higher fare. Stops have been packed since five in the morning.'
      ),
      [t('Poner buses municipales', 'Run city buses'), -6, 'commute', -8, 'approval', 2],
      [t('Aprobar el aumento', 'Approve the increase'), 1, 'approval', -4, 'commute', -4],
    ],
    [
      t('Una valla en la plaza', 'A billboard in the square'),
      t(
        'Una marca paga por poner un pollo inflable de doce metros en la Plaza del Hierro.',
        'A brand will pay to put a twelve-metre inflatable chicken in Plaza del Hierro.'
      ),
      [t('Que venga el pollo', 'Bring the chicken'), 8, 'approval', -4, 'tourists', 300],
      [t('Aquí no, mi amor', 'Not here, my dear'), 0, 'approval', 2],
    ],
    [
      t('Caimanera de madrugada', 'Midnight pickup game'),
      t(
        'La cancha de Unare se llena de noche, pero juegan con los faros de los carros.',
        'The Unare court fills up at night, but they play by car headlights.'
      ),
      [t('Poner reflectores', 'Install floodlights'), -4, 'robbery', -10],
      [t('Jugar con ellos', 'Join the game'), 0, 'approval', 3, 'response', 1],
    ],
  ]
}
// More messages from the six districts, in the order of `petitions`, which
// holds the first line of each kind: one while the service fails, one once it works.
const neighbourVoices = [
  {
    bad: [
      ['Se me dañó la nevera, alcalde.', 'My fridge just died, mayor.'],
      ['Cenamos con velas. Romántico no fue.', 'Candlelit dinner. Not the romantic kind.'],
    ],
    good: [['Un mes sin comprar velas. Anótalo.', 'A whole month without buying candles.']],
  },
  {
    bad: [
      ['Pasaron tres perreras y ni un bus.', 'Three pickups went by and not one bus.'],
      ['Llegué tarde otra vez. Te eché la culpa.', 'Late again. I blamed you.'],
    ],
    good: [['Me senté en el bus. ¡Me senté!', 'I got a seat on the bus. A seat!']],
  },
  {
    bad: [
      ['Guardo el teléfono hasta en mi casa.', 'I hide my phone even at home.'],
      ['Aquí el que corre no hace ejercicio.', 'People running here are not exercising.'],
    ],
    good: [
      ['Saqué el teléfono en la calle y no pasó nada.', 'I used my phone outside. Nothing happened.'],
    ],
  },
  {
    bad: [['Somos 45 en el salón, con la profe.', 'There are 45 of us in class, teacher included.']],
    good: [['Mi abuela ya me corrige los mensajes.', 'My grandma now corrects my texts.']],
  },
  {
    bad: [
      ['Me bañé con tobito. Otra vez.', 'Bucket shower. Again.'],
      ['Abrí la llave y salió aire.', 'I opened the tap and got air.'],
    ],
    good: [['Me bañé dos veces. Porque sí.', 'I showered twice. Because I can.']],
  },
  {
    bad: [
      ['Apagamos el fuego con la manguera del vecino.', 'We put it out with the neighbour’s hose.'],
    ],
    good: [['Llegaron antes de que colgara.', 'They got here before I hung up.']],
  },
]
// A different district writes each month. Its service decides the tone.
function neighbourMessage(s) {
  const from = (s.month * 5 + 1) % petitions.length
  const [place, metric, , goal, sign, ...first] = petitions[from]
  const pleased = (s.metrics[metric] - goal) * sign >= 0
  const lines = pleased
    ? [first.slice(2), ...neighbourVoices[from].good]
    : [first.slice(0, 2), ...neighbourVoices[from].bad]
  const [es, en] = lines[Math.floor(s.month / petitions.length) % lines.length]
  return { from, place, pleased, text: lang === 'es' ? es : en }
}
