// Boarding points are on the street outside each landmark. Every pair
// consists of a distinct pickup and drop-off with a separate approach.
const yummyRoute = (() => {
  const quick = [
    ['Plaza del Hierro', -68, -28, 16],
    ['Teatro Guayana', 355, -180, 16],
    ['Palacio de Justicia', 587, -4, 16],
    ['Monumento a la Familia', 1090, -13, 16],
    ['Los Saltos · Calle 02', 1275, -281, 16],
    ['Colegio Loyola', 1758, -314, 16],
    ['Los Saltos · Calle 04', 1500.2, -198.1, 16],
    ['Savoye · Los Saltos', 1263, -347, 16],
  ]
  return {
    start: { x: -268, z: 44, a: 1.226 },
    quick,
    coast: [...quick.slice(0, -1), ['C.C. Costa América', 789, -939, 16]],
    clients: ['Mari', 'Leo', 'Andrés', 'Clara Vegas'],
    fares: [4, 5, 6],
  }
})()
