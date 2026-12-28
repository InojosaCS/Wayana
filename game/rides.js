// Street entrances, in pickup/drop-off pairs. The initial camera faces west
// along Calle Cuchivero, looking toward the Movistar tower.
const yummyRoute = {
  start: { x: 469.5, z: -220.6, a: -1.915 },
  quick: [
    ['Torre Movistar', 311, -164, 16],
    ['Orinokia Mall', -1129, 207, 16], // Las Américas entrance facing Daka and Traki
    ['C.C. Alta Vista II', -597, 339, 16],
    ['Colegio Loyola', 1855, -373, 16],
    ['CTE Cachamay', 3514.7, -1819.9, 14], // West entrance, on the stadium side of the access lane
    ['El Ítalo', 2236.7, 1517, 16], // Enter the drop-off zone at the Calle de Los Clubes gate
    ['Los Saltos · Calle 04', 1500.2, -198.1, 16],
    ['C.C. Costa América', 800, -928, 16],
  ],
  clients: ['Mari', 'Leo', 'Andrés', 'Clara'],
  fares: [4, 5, 6],
}
