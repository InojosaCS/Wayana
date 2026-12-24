// All four cases are open together. Deltas are percentage points in the
// order used by the controls, the preview and the election summary.
const sectors = ['Healthcare', 'Transport', 'Economy', 'Public services']
const sectorIcons = ['Healthcare', 'Transit', 'Jobs', 'Power']
const issueSites = [4, 8, 2, 6]
const safetyLine = 50
const challenges = [
  { title: 'Lights out', funds: 12, start: [30, 32, 33, 27] },
  { title: 'Market slowdown', funds: 11, start: [29, 34, 25, 29] },
  { title: 'Transport strike', funds: 10, start: [30, 26, 33, 31] },
]
const cityCases = [
  {
    title: 'No night shift',
    place: 'Hospital Uyapar',
    message: 'A line of patients waits outside emergency care. Who will see them tonight?',
    plans: [
      {
        name: 'Pay for extra shifts',
        cost: 2,
        change: [19, 0, 2, 0],
        support: 3,
        report: 'The emergency room stays open overnight.',
      },
      {
        name: 'Reopen the surgical ward',
        cost: 4,
        change: [28, 0, 4, 0],
        support: 9,
        report: 'Local nurses return and the surgical backlog starts to clear.',
      },
    ],
  },
  {
    title: 'Stranded commuters',
    place: 'Terminal de pasajeros',
    message:
      'Drivers are protesting a shortage of spare parts. The last bus leaves before the factory shift ends.',
    plans: [
      {
        name: 'Reschedule the last buses',
        cost: 2,
        change: [0, 18, 4, 0],
        support: 3,
        report: 'Shift workers catch the last bus home.',
      },
      {
        name: 'Repair the bus fleet',
        cost: 4,
        change: [0, 27, 8, 0],
        support: 7,
        report: 'Mechanics get paid and three more routes reopen.',
      },
    ],
  },
  {
    title: 'Shutters down',
    place: 'Mercado de Unare',
    message: 'Vendors cannot cover the rent. Empty stalls mean fewer customers for the whole market.',
    plans: [
      {
        name: 'Cut rent and pool deliveries',
        cost: 2,
        change: [0, 3, 14, 0],
        support: 3,
        report: 'Vendors share a truck and keep their stalls.',
      },
      {
        name: 'Renovate the market',
        cost: 4,
        change: [0, 0, 22, 5],
        support: 8,
        report: 'New stalls open with running water and reliable power.',
      },
    ],
  },
  {
    title: 'No power, no water',
    place: 'Los Olivos',
    message: 'A transformer failed. The pumps stopped and families are carrying water upstairs.',
    plans: [
      {
        name: 'Rent generators for the pumps',
        cost: 2,
        change: [3, 0, 0, 19],
        support: 3,
        report: 'Water is flowing again, including at the clinic.',
      },
      {
        name: 'Rebuild the substation',
        cost: 4,
        change: [7, 0, 0, 28],
        support: 8,
        report: 'The pumps and vaccine refrigerators have backup power.',
      },
    ],
  },
]
const campaignPlans = [
  {
    name: 'Hold a public assembly',
    cost: 0,
    reach: 6,
    risk: 0,
    report: 'Residents put their demands on the record.',
  },
  {
    name: 'Run a local radio campaign',
    cost: 1,
    reach: 12,
    risk: 0,
    report: 'Your plan reaches voters across the city.',
  },
  {
    name: 'Take the contractor’s money',
    cost: -2,
    reach: 15,
    risk: 25,
    report: 'The donation leaked. Both rivals demand an audit.',
  },
]
