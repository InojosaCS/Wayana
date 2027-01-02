const icons = {
  banknote:
    '<rect x="1.5" y="5" width="21" height="14" rx="3" fill="#6de2b0"/><circle cx="12" cy="12" r="3.6" fill="#e8ffcf"/><path d="M5 12h.2M19 12h-.2"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16" stroke-width="2.6"/>',
  hall: '<path fill="#79c8fa" d="M3 9h18L12 3Z"/><path d="M5 9v10m5-10v10m4-10v10m5-10v10"/><path fill="#fff" d="M2 19h20v3H2z"/><path d="M12 3V1h4"/>',
  star: '<path fill="#ffcc32" d="m12 1 3.3 6.9L23 9l-5.6 5.4 1.4 7.6-6.8-3.6L5.2 22l1.4-7.6L1 9l7.7-1.1Z"/>',
  ballot:
    '<path fill="#bda8ff" d="M2 13h20v9H2zM2 13l3-5h14l3 5"/><path fill="white" d="M6 11V2h12v9"/><path d="m9 6 2 2 4-4M8 17h8"/>',
  homes: '<path fill="#7ce1b3" d="m3 10 9-8 9 8v11H3z"/><path d="M1 11 12 1l11 10M9 21v-8h6v8"/>',
  race: '<path d="M4 22V3"/><path fill="white" d="M4 4c6-5 11 3 17-1v11c-6 4-11-4-17 1Z"/><path fill="currentColor" stroke="none" d="M4 4q3-2 6-1v5.5q3 0 5 1V4q4 1 6-1v5.5q-3 2-6 1V15l-5-1V8.5q-3-1-6 1Z"/>',
  uturn: '<path d="M18 21V9.5a5.5 5.5 0 0 0-11 0V16m-4-4 4 4.5 4-4.5" stroke-width="2.9"/>',
  chevron: '<path d="m9 5 7 7-7 7" stroke-width="2.7"/>',
  list: '<path d="M9 5h12M9 12h12M9 19h12M3 5h.7M3 12h.7M3 19h.7" stroke-width="2.8"/>',
  walk: '<circle cx="14" cy="4" r="2"/><path d="m5 12 2-4 5-1 4 5h4m-8-4-2 6 5 3 1 5m-6-8-2 5-4 2"/>',
  map: '<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 2v17m8-14v17"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  alert:
    '<path d="M9.6 4a2.8 2.8 0 0 1 4.8 0l8 14a2 2 0 0 1-2 3H3.6a2 2 0 0 1-2-3z" fill="#ffce50"/><path d="M12 9v4m0 4h.01"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
  location: '<path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.75"/>',
  Power:
    '<path fill="#ffca28" d="M14 1 3 14h8l-1 9 11-14h-8Z"/><path stroke="#fff6a6" stroke-width="1.3" d="M11 8 8 12"/>',
  Water:
    '<path fill="#33baff" d="M12 1C10 5 4 11 4 15a8 8 0 0 0 16 0c0-4-6-10-8-14Z"/><path stroke="white" d="M8 14q-1 3 2 4"/>',
  Healthcare:
    '<path fill="#ff6363" d="M8 2h8v6h6v8h-6v6H8v-6H2V8h6Z"/><path stroke="#ffd6cf" d="M10 5v4"/>',
  Transit:
    '<rect x="3" y="2" width="18" height="19" rx="4" fill="#b097fc"/><path d="M6 21v1m12-1v1M6 17h1m10 0h1"/><rect x="6" y="6" width="12" height="7" rx="1" fill="#edfbff" stroke-width="1.5"/>',
  Jobs: '<path d="M8 7V5q0-2 2-2h4q2 0 2 2v2" fill="none"/><rect x="1.5" y="7" width="21" height="14" rx="3" fill="#42d398"/><path d="M2 11q10 5 20 0" fill="none"/><path fill="#ffcf32" d="M10 12h4v4h-4z"/>',
  Budget:
    '<g fill="#ffb323"><path d="M2 8v9c0 4 14 4 14 0V8"/><path d="M2 12c0 4 14 4 14 0" fill="none"/><ellipse cx="9" cy="8" rx="7" ry="3.5" fill="#ffdf57"/><circle cx="16" cy="15" r="6.7" fill="#ffda40"/><path d="M16 12v6" stroke="#b57508"/></g>',
  Population:
    '<circle cx="6" cy="9" r="3.5" fill="#99ddff"/><path d="M1 19v-2a5 5 0 0 1 11 0v2Z" fill="#62b1fc"/><path d="M7 21v-3a7.5 6 0 0 1 15 0v3Z" fill="#4ea6fc"/><circle cx="14.5" cy="7.5" r="4.6" fill="#86d8ff"/>',
  Approval:
    '<path d="M12 22C-9 9 5-3 12 6 19-3 33 9 12 22Z" fill="#ff5b68"/><path d="M5 10q0-3 3-3" stroke="#ffd4d4" fill="none"/>',
  sound:
    '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  horn: '<path fill="#ffcc32" d="M8 9 19 4v15L8 14Z"/><path d="M8 9H5a2.5 2.5 0 0 0 0 5h3m0-1v5q3 2 4 0v-2m10-7v5"/>',
  album:
    '<rect x="3" y="2" width="13" height="17" rx="2.5" fill="#ff6b4a"/><rect x="8" y="5" width="13" height="17" rx="2.5" fill="#ffcc32"/><path d="m14.5 9.5 1.2 2.6 2.8.4-2 2 .5 2.8-2.5-1.4-2.5 1.4.5-2.8-2-2 2.8-.4Z" fill="#fff" stroke-width="1.3"/>',
  camera:
    '<path d="M2.5 8H7l2-3h6l2 3h4.500v11.500h-19z" fill="#fff" fill-opacity=".25"/><circle cx="12" cy="13.3" r="3.6"/>',
  share: '<path d="M12 15V3m-4 4 4-4 4 4M5 12v8.500h14V12"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m16 9 6 6m-6 0 6-6"/>',
  settings:
    '<path d="M10 2h4l.7 2.7 2 .9 2.6-1.1 2.2 3.4-2 2.2v3.7l2 2.2-2.2 3.4-2.6-1-2 .9L14 22h-4l-.7-2.7-2-.9-2.6 1-2.2-3.4 2-2.2v-3.7l-2-2.2 2.2-3.4 2.6 1.1 2-.9Z"/><circle cx="12" cy="12" r="3.5"/>',
  goal: '<path fill="#ffc43a" d="M2 5h20q0 8-10 8T2 5Z"/><path fill="#ffda39" d="M6 3h12q0 13-6 13T6 3Z"/><path d="M12 16v4m-5 1h10"/><path d="M9 6v3" stroke="#ffffce"/>',
  book: '<rect x="4" y="4" width="16" height="18" rx="2" fill="#69b5fc"/><path fill="#fff" d="M7 7h10v12H7z" stroke="none"/><path d="M9 11h6m-6 4h4" stroke-width="1.5"/><rect x="8" y="2" width="8" height="5" rx="2" fill="#ffcc35"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  reset:
    '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  down: '<path d="m6 10 6 6 6-6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  chart: '<path d="M4 19v-5m7 5V5m7 14v-9" stroke-width="4"/>',
  date: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/>',
  flag: '<rect x="1" y="4" width="22" height="16" fill="#ffce23" stroke="none"/><path d="M1 12h22" stroke="#10479a" stroke-width="5.5"/><path d="M1 17.4h22" stroke="#ed3744" stroke-width="5.3"/><path d="M6 13.6Q12 8 18 13.6" stroke="white" stroke-dasharray=".15 1.65" stroke-width="1.1"/><rect x="1" y="4" width="22" height="16" rx="1" stroke-width="1.3"/>',
}
const icon = (key, size = 24) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`
