// Original practice questions. The first answer is correct before shuffling.
const bachillerato = [
  [
    'Álgebra',
    'Si 3x − 5 = 16, ¿cuánto vale x?',
    '7',
    '11',
    '3',
    'Suma 5 a ambos lados y divide 21 entre 3.',
  ],
  [
    'Geometría',
    'Una cancha mide 30 m por 40 m. ¿Cuánto mide su diagonal?',
    '50 m',
    '70 m',
    '35 m',
    'Por Pitágoras, la diagonal es la raíz de 900 + 1.600.',
  ],
  [
    'Probabilidad',
    'Hay 3 metras azules y 2 verdes en una bolsa. Sacas una al azar. ¿Qué probabilidad hay de que sea verde?',
    '40 %',
    '60 %',
    '20 %',
    'Dos de las cinco metras son verdes.',
  ],
  [
    'Física',
    'Una buseta recorre 18 km en 30 minutos. ¿Cuál es su rapidez media?',
    '36 km/h',
    '9 km/h',
    '54 km/h',
    'Divide 18 km entre media hora.',
  ],
  [
    'Física',
    'En la central de Guri, ¿qué energía entrega el generador a la red?',
    'Eléctrica',
    'Térmica',
    'Química',
    'Las turbinas giran y el generador convierte ese movimiento en electricidad.',
  ],
  [
    'Química',
    'Un átomo neutro de carbono tiene 6 protones. ¿Cuántos electrones tiene?',
    '6',
    '12',
    '3',
    'La carga positiva y la negativa se compensan.',
  ],
  [
    'Química',
    'A 25 °C, una solución tiene pH 3. ¿Cómo se clasifica?',
    'Ácida',
    'Básica',
    'Neutra',
    'A esa temperatura, un pH menor que 7 indica acidez.',
  ],
  [
    'Biología',
    '¿En qué orgánulo de una hoja ocurre la fotosíntesis?',
    'Cloroplasto',
    'Mitocondria',
    'Núcleo',
    'Los cloroplastos contienen clorofila que capta la luz.',
  ],
  [
    'Biología',
    '¿Qué células de la sangre transportan la mayor parte del oxígeno?',
    'Glóbulos rojos',
    'Plaquetas',
    'Glóbulos blancos',
    'La hemoglobina de los glóbulos rojos se une al oxígeno.',
  ],
  [
    'Historia',
    '¿Qué se declaró en Venezuela el 5 de julio de 1811?',
    'La independencia',
    'La abolición de la esclavitud',
    'La creación de la Gran Colombia',
    'El Congreso declaró la independencia de siete provincias.',
  ],
  [
    'Historia',
    '¿En qué año se libró la batalla de Carabobo que consolidó la independencia?',
    '1821',
    '1810',
    '1830',
    'El ejército patriota venció el 24 de junio de 1821.',
  ],
  [
    'Geografía',
    '¿Qué río desemboca en el Orinoco en Ciudad Guayana?',
    'Caroní',
    'Apure',
    'Caura',
    'Puerto Ordaz y San Félix están junto a la confluencia del Caroní y el Orinoco.',
  ],
  [
    'Geografía',
    '¿Cuál es la capital del estado Bolívar?',
    'Ciudad Bolívar',
    'Ciudad Guayana',
    'Upata',
    'Ciudad Bolívar se conocía antes como Angostura.',
  ],
  [
    'Castellano',
    'En «Llegaron los muchachos a clase», ¿cuál es el sujeto?',
    'Los muchachos',
    'Llegaron',
    'A clase',
    'El sujeto concuerda en número con el verbo, aunque aparezca después.',
  ],
  [
    'Literatura',
    '¿Quién escribió Doña Bárbara?',
    'Rómulo Gallegos',
    'Andrés Bello',
    'Arturo Uslar Pietri',
    'Gallegos situó la novela en los llanos venezolanos.',
  ],
  [
    'Castellano',
    '¿Por qué lleva tilde la palabra «río»?',
    'Por el hiato con í tónica',
    'Porque es aguda',
    'Porque es esdrújula',
    'La vocal cerrada tónica se separa de la abierta en dos sílabas, rí-o.',
  ],
]
function schoolQuiz() {
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[items[i], items[j]] = [items[j], items[i]]
    }
    return items
  }
  // Keep a mix of language, sciences, math and Venezuelan studies on every attempt.
  const questions = shuffle(
    [
      [0, 3, 2],
      [3, 7, 2],
      [7, 9, 1],
      [9, 13, 3],
      [13, 16, 2],
    ].flatMap(([a, b, count]) => shuffle(bachillerato.slice(a, b)).slice(0, count))
  )
  return {
    questions: questions.map(([subject, text, a, b, c, why]) => ({
      subject,
      text,
      options: shuffle([a, b, c]),
      answer: a,
      why,
    })),
    index: 0,
    score: 0,
    choice: null,
  }
}
