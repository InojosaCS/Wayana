let lang = globalThis.document?.documentElement?.lang === 'en' ? 'en' : 'es'
try {
  const saved = localStorage.getItem('pzo.language')
  if (saved === 'en' || saved === 'es') lang = saved
} catch {}
const spanish = new Map()
function pair(a, b) {
  spanish.set(a, b)
}
pair('J toggles music. L switches languages.', 'J activa o silencia la música. L cambia el idioma.')
pair(
  'Municipal patrols warn you after a second above 70 km/h. Stay at or below 50 km/h for two seconds to clear the warning.',
  'Las patrullas municipales te avisan si superas los 70 km/h durante un segundo. Mantén 50 km/h o menos por dos segundos para quitar el aviso.'
)
pair('Drive Alta Vista', 'Recorrer Alta Vista')
pair('Carrera Guri · V — Camera', 'Carrera Guri · V — Cámara')
pair(
  'When driving, press V to switch between chase and hood views.',
  'Al conducir, pulsa V para alternar entre la vista trasera y la del capó.'
)
const dictionary = `Mayoral race|Elección municipal
Election watch|Panorama electoral
Street protest|Protesta vecinal
A private offer|Una oferta privada
Campaign trail|Gira electoral
Corruption investigation|Investigación por corrupción
On the record|Declaración pública
Step out to campaign|Bájate para hacer campaña
Press E to step out and meet residents.|Pulsa E para bajarte y hablar con los vecinos.
Meet residents here|Hablar con los vecinos aquí
Meet residents|Hablar con vecinos
Mark on map|Marcar en mapa
You|Tú
Campaign reach|Alcance electoral
Campaign stop|Punto de campaña
Campaign|Campaña
Canvassed|Visita realizada
Protest in progress|Protesta en curso
Protest|Protesta
Political decision pending|Decisión política pendiente
Corruption|Corrupción
Reach|Alcance
W / S to move or reverse. A / D to steer. Hold Shift to run. Drag to look around.|W / S para avanzar o retroceder. A / D para girar. Mantén Shift para correr. Arrastra para mirar alrededor.
E to enter or leave your car. Space brakes. R brings your car to a nearby road.|E para subir o bajar del carro. Espacio frena. R trae tu carro.
Meet residents on foot within 135 m of a campaign stop. Use P for your next stop and the yellow waypoint. The dashed line shows direction, not a driving route.|Habla con vecinos a pie a menos de 135 m de un punto de campaña. Usa P para ver el próximo destino. La línea amarilla indica la dirección en línea recta.
Press M or tap Map and Street to switch views. Search for a place or tap the map to set a waypoint. V changes the street camera.|Pulsa M o usa Mapa y Calle para cambiar de vista. Busca un lugar o toca el mapa para marcar un destino. V cambia la cámara de calle.
Map|Mapa
Street|Calle
Switch views|Cambiar de vista
Search Puerto Ordaz|Buscar en Puerto Ordaz
Search for a street or place|Buscar una calle o un lugar
No places found|No se encontraron lugares
Zoom in|Acercar
Zoom out|Alejar
On foot|A pie
Rotate view|Girar vista
Drag to pan. Right-drag to rotate or tilt. Q and E rotate the aerial view. G saves a photo. F3 shows rendering statistics.|Arrastra para mover el mapa. Arrastra con el botón derecho para girar o inclinar la vista. Q y E giran la vista aérea. G guarda una foto. F3 muestra datos de rendimiento.
You are here|Estás aquí
Marked location|Ubicación marcada
Remove waypoint|Quitar destino
Waypoint|Destino
Neighborhood|Sector
Building|Edificio
Landmark|Punto de interés
Map location|Ubicación en el mapa
Switch camera|Cambiar cámara
Call car|Llamar al carro
Street controls|Controles
Free roam|Exploración
Your first decision and its outcome will appear here.|Aquí aparecerá tu primera decisión y su resultado.
This replaces your current campaign and decision history.|Se reemplazarán tu campaña actual y el historial de decisiones.
Progress saves automatically in this browser.|El progreso se guarda automáticamente en este navegador.
Storage unavailable. Keep this tab open to play.|No se puede guardar. Mantén esta pestaña abierta.
Roads, riverbanks, parks and building footprints are based on|Las vías, riberas, parques y edificios se basan en
, ODbL 1.0, via Geofabrik. The terrain is flat. Building heights, architecture and street details are stylized. The people, politics and finances are fictional.|, ODbL 1.0, vía Geofabrik. El terreno es plano. Las alturas, la arquitectura y los detalles son aproximados. Los personajes, la política y las finanzas son ficticios.
AI-illustrated portraits|retratos creados con IA
About Puerto Ordaz|Acerca de Puerto Ordaz
Sound effects|Efectos de sonido
Off|No
On|Sí
How to play|Cómo jugar
Map & credits|Mapa y créditos
Restart game|Reiniciar partida
Restart your term?|¿Reiniciar tu gestión?
New campaign|Nueva campaña
Keep playing|Seguir jugando
Settings|Configuración
Controls|Controles
Issues|Problemas
City services|Servicios
Parks|Parques
Squares|Plazas
Sports|Deporte
Shopping|Comercios
Culture|Cultura
Skyline|Torres
City life|Vida urbana
View on map|Ver en el mapa
City map|Mapa de la ciudad
Street map|Mapa vial
City hall|Alcaldía
Politics|Política
Drive car|Manejar
Exit car|Bajar
Car|Carro
Run|Correr
Fast travel|Viaje rápido
Close ×|Cerrar ×
Close|Cerrar
Locate me|Mi posición
Review|Revisar
No road nearby|No hay vías cercanas
Your car is marked on the map. Press R to call it.|El carro está marcado en el mapa. Pulsa R para llamarlo.
Move to an open spot to call your car.|Busca un lugar despejado para llamar al carro.
Power|Electricidad
Water|Agua
Healthcare|Salud
Transit|Transporte
Jobs|Empleo
Approval|Aprobación
Population|Población
Budget|Presupuesto
City accounts|Cuentas municipales
Term goals|Metas de gestión
Your mandate|Tu mandato
Your results|Tus resultados
Mayor’s office|Alcaldía
Public works|Obras públicas
Project funded|Obra financiada
Return to map|Regresar
Term complete|Gestión terminada
Insufficient funds|Fondos insuficientes
Fund project|Financiar obra
Election results|Resultados electorales
Election day|Día de elecciones
Election|Elección
You won reelection!|¡Ganaste la reelección!
A new mayor takes office|Se juramenta un nuevo alcalde
See election results|Ver resultados electorales
See results|Ver resultados
Start a new term|Iniciar otra gestión
Results|Resultados
Review decisions|Revisar decisiones
Decision log|Historial
Free|Sin costo
City engineer|Ingeniera municipal
Bus driver|Chofer de autobús
Physician|Médica
Move here|Mover aquí
Drag your sim or pick a place|Arrastra a tu personaje o elige un lugar
Camera|Cámara
Drive|En carro
Find me|Ubicarme
Drag to move your sim. Click to center.|Arrastra para mover a tu personaje. Pulsa para centrar.
Moved here|Te moviste aquí
Pick a point closer to land or a street|Elige un punto más cerca de tierra o de una calle
Enable WebGL and reload to explore the city.|Activa WebGL y vuelve a cargar la página para explorar la ciudad.
Vote share|Tus votos
Five minutes to fix the city|Cinco minutos para salvar la ciudad
Finish your term|Termina tu gestión
Get more votes than both rivals. A tie loses.|Supera a ambos rivales en votos. Un empate es una derrota.
Start · 5:00|Empezar · 5:00
Explore first|Explorar primero
Stable|Estable
In crisis|En crisis
Reelected|Reelecto
Lost|Derrota
You earned another term|Ganaste otro mandato
The city holds. You lost the vote.|La ciudad resiste. Perdiste la elección.
Reelected in a city in crisis|Reelecto con la ciudad en crisis
A new mayor inherits a crisis|El nuevo alcalde hereda una crisis
Time’s up|Se acabó el tiempo
Election night|Noche electoral
votes cast|votaciones completadas
Lowest service|Servicio más débil
What could change the result?|¿Qué podría cambiar el resultado?
Three alternate endings use your actual budget decisions and campaign record. They do not change your result.|Estos tres finales alternativos usan tus decisiones de presupuesto y de campaña. Tu resultado se mantiene.
Another blackout|Otro apagón
A transit strike|Un paro de transporte
A public audit|Una auditoría pública
Play|Jugar
Mayor|Alcalde
Transport|Transporte
Economy|Economía
Public services|Servicios públicos
Lights out|Apagón
Market slowdown|Mercado en crisis
Transport strike|Paro de transporte
No night shift|Sin guardia nocturna
A line of patients waits outside emergency care. Who will see them tonight?|Hay una cola frente a urgencias. ¿Quién atenderá a los pacientes esta noche?
Pay for extra shifts|Pagar guardias extra
The emergency room stays open overnight.|Urgencias sigue abierta toda la noche.
Reopen the surgical ward|Reabrir los quirófanos
Local nurses return and the surgical backlog starts to clear.|Vuelven las enfermeras y se retoman las cirugías pendientes.
Stranded commuters|Pasajeros varados
Drivers are protesting a shortage of spare parts. The last bus leaves before the factory shift ends.|Los choferes protestan por la falta de repuestos. El último bus sale antes de que termine el turno de fábrica.
Reschedule the last buses|Retrasar las últimas salidas
Shift workers catch the last bus home.|Los trabajadores alcanzan el último bus a casa.
Repair the bus fleet|Reparar la flota de autobuses
Mechanics get paid and three more routes reopen.|Los mecánicos cobran y se recuperan tres rutas.
Shutters down|Puestos cerrados
Vendors cannot cover the rent. Empty stalls mean fewer customers for the whole market.|Los vendedores no pueden pagar el alquiler. Cada puesto vacío le quita clientes al mercado.
Cut rent and pool deliveries|Bajar alquileres y compartir fletes
Vendors share a truck and keep their stalls.|Los vendedores comparten un camión y conservan sus puestos.
Renovate the market|Renovar el mercado
New stalls open with running water and reliable power.|Abren puestos con agua y electricidad estable.
No power, no water|Sin luz ni agua
A transformer failed. The pumps stopped and families are carrying water upstairs.|Falló un transformador. Se pararon las bombas y las familias suben agua en tobos.
Rent generators for the pumps|Alquilar plantas para las bombas
Water is flowing again, including at the clinic.|Vuelve el agua a los hogares y al ambulatorio.
Rebuild the substation|Reconstruir la subestación
The pumps and vaccine refrigerators have backup power.|Las bombas y las neveras de vacunas tienen energía de respaldo.
Hold a public assembly|Convocar una asamblea
Residents put their demands on the record.|Los vecinos dejan constancia de sus reclamos.
Run a local radio campaign|Hacer campaña en la radio
Your plan reaches voters across the city.|Tu propuesta llega a toda la ciudad.
Take the contractor’s money|Aceptar dinero del contratista
The donation leaked. Both rivals demand an audit.|Se filtró el aporte. Ambos rivales exigen una auditoría.
Show city issues|Ver problemas de la ciudad
Outside the playable area|Fuera de la zona de juego
Edge of the playable area|Límite de la zona de juego
City budget|Presupuesto municipal
Open|Abrir
of votes|de votos
stable|estables
Available|Disponible
After|Saldo
Votes|Votos
No change|Sin cambios
Your plan|Tu plan
Selected|Elegido
Remove plan|Retirar plan
Change plan|Cambiar plan
The new price includes the refund of the previous plan.|El precio incluye el reembolso del plan anterior.
You can change plans until election time.|Puedes cambiar de plan hasta las elecciones.
One plan per area. Changing plans refunds the old one.|Un plan por área. Si lo cambias, recuperas el costo anterior.
Set aside|Reservado
Available funds|Fondos disponibles
Over budget|Falta dinero
Lead|Ventaja
Vote now|Votar ya
Call election|Ir a elecciones
Back to budget|Volver al presupuesto
Back to results|Volver a resultados
Budget plan|Plan de gobierno
Protest at the terminal|Protesta en el terminal
Meet voters|Hablar con vecinos
Visit complete|Visita realizada
Residents join your campaign.|Los vecinos se unen a tu campaña.
The funds return to your budget.|El dinero vuelve al presupuesto.
Plan withdrawn|Plan retirado
Campaign withdrawn|Campaña retirada
Plan updated|Plan actualizado
At risk|En riesgo
Keep every bar at 50% or more.|Sube las cuatro barras al 50% o más.
Each bar needs at least 50%.|Cada barra necesita al menos 50%.
Raise every bar to 50% and beat both rivals.|Lleva las cuatro barras al 50% y supera a ambos rivales.
You lead the race.|Vas ganando.
You need more votes than either rival.|Debes superar en votos a ambos rivales.
You have five minutes. Spend the budget on four urgent problems in Puerto Ordaz.|Tienes cinco minutos para resolver cuatro urgencias en Puerto Ordaz.
Choose one plan per area. You can change it before the election.|Elige un plan por área. Puedes cambiarlo antes de las elecciones.
The clock keeps running when you leave. Call the election early or wait for time to run out.|El reloj sigue si sales. Puedes adelantar las elecciones o esperar a que se acabe el tiempo.
The vote is final. Your budget and the polls will be locked.|La votación es definitiva. Ya no podrás cambiar tu presupuesto ni hacer campaña.
Call the election now?|¿Adelantar las elecciones?
Keep planning|Seguir planificando
Try again|Reintentar
Next challenge|Siguiente reto
Play again|Volver a jugar
Restart challenge|Reiniciar reto
Challenge|Reto
The clock keeps running on the map.|El reloj sigue corriendo en el mapa.
Net price after refund|Precio con reembolso
Completed|Completado
Review plans|Ver planes
The polls are tied or a rival is ahead. Campaign to win more votes.|Hay un empate o te gana un rival. Haz campaña para conseguir más votos.
Water and power|Agua y luz
Your rivals|Tus rivales
Soto campaigns on health and transport. León promises jobs and reliable power.|Soto defiende la salud y el transporte. León promete empleo y electricidad estable.
The contractor offers cash in return for a contract. Corruption costs votes.|El contratista ofrece dinero a cambio de una obra. La corrupción te resta votos.
Visit the terminal on foot to win extra votes once.|Visita el terminal a pie para ganar votos una sola vez.
Walk at the terminal|Ir al terminal a pie
Election forecast|Pronóstico electoral
Count the votes|Contar los votos
First place|Primer lugar
Behind or tied|Empate o desventaja
The city is stable.|La ciudad está estable.
Stable areas|Áreas estables
Vote to finish|Vota para terminar
Plans funded|Planes financiados
Reelection|Reelección
Vote lead|Ventaja electoral
Tied|Empate
You need a higher vote share than both rivals.|Necesitas más votos que ambos rivales.
B or F opens the budget. P opens the campaign. I shows the four issues.|B o F abre el presupuesto. P abre la campaña. I muestra los cuatro problemas.
Start with any service. The cost and final values appear on each plan.|Empieza por cualquier área. Cada plan muestra su costo y los valores finales.
Remaining|Saldo
All challenges complete|Completaste todos los retos
Your budget is locked.|Tu presupuesto está cerrado.
Your decisions|Tus decisiones
Plans|Planes
Withdraw|Retirar
Service target|Meta por área
Estimated vote|Voto estimado
Vote share after this choice|Votos tras elegir
Water and electricity share one public services bar.|Agua y electricidad comparten la barra de servicios públicos.
Choose an area|Elige un área
See on map|Ver en el mapa
Campaign to win more votes|Haz campaña para ganar votos
Both goals reached|Lograste ambas metas
At least 50% in every area|Al menos 50% en cada área
Select an area to change its plan.|Elige un área para cambiar su plan.
No campaign|Sin campaña
New term|Nuevo mandato
This replaces your current plan.|Esto reemplaza tu plan actual.
Spend|Gastar
Change|Cambio
Elections|Elecciones
Mayor of Puerto Ordaz|Alcalde de Puerto Ordaz`
dictionary.split('\n').forEach((line) => pair(...line.split('|')))
function tr(txt) {
  if (lang !== 'es' || !txt) return txt
  const s = txt.trim()
  if (spanish.has(s)) return txt.replace(s, spanish.get(s))
  if (/\s+·\s+/.test(s))
    return txt
      .split(/(\s*·\s*)/)
      .map((v, i) => (i % 2 ? v : tr(v)))
      .join('')
  return txt
    .replace('Last ', 'Últimos ')
    .replace(' on foot', ' a pie')
    .replace(' available', ' disponibles')
}
function translate(root) {
  if (lang !== 'es') return
  let walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode())
    if (n.nodeValue.trim()) n.nodeValue = tr(n.nodeValue)
  root.querySelectorAll('[aria-label]').forEach((b) => (b.ariaLabel = tr(b.ariaLabel)))
}
function languageLabel() {
  const globe = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/></svg>`
  return (
    globe +
    ['es', 'en']
      .map((code) => {
        const name = code === 'es' ? 'Español' : 'English'
        return `<button class="languageSwitch" type="button" onclick="changeLanguage('${code}')" lang="${code}" aria-label="${name}" title="${name} (L)" aria-pressed="${code === lang}">${code.toUpperCase()}</button>`
      })
      .join('')
  )
}
function changeLanguage(next = lang === 'es' ? 'en' : 'es') {
  if (next === lang) return
  const refocus = $('lang').contains(document.activeElement)
  lang = next
  try {
    localStorage.setItem('pzo.language', lang)
  } catch {}
  applyLanguage()
  if (refocus) $('lang').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
  lastPrompt = ''
  render()
  if (!$('mapDetail').hidden) renderPoint(waypoint(), destination)
  if (!matches.hidden) showMatches()
  if (popup.open && !checkDeadline()) {
    const scroll = popup.scrollTop
    const expanded = Array.from(popup.querySelectorAll('details'), (detail) => detail.open)
    refreshDialog()
    popup.querySelectorAll('details').forEach((detail, i) => {
      detail.open = !!expanded[i]
    })
    popup.scrollTop = scroll
    popup.querySelector('.languageSwitch[aria-pressed=true]')?.focus({ preventScroll: true })
  }
}
const fixedLabels = []
for (let id of ['radar', 'touch', 'atlas', 'mapToolsPanel']) {
  const nodes = document.createTreeWalker($(id), NodeFilter.SHOW_TEXT)
  for (let node = nodes.nextNode(); node; node = nodes.nextNode())
    if (node.nodeValue.trim() && node.parentElement.id !== 'tourLink')
      fixedLabels.push([node, node.nodeValue])
}
function applyLanguage() {
  document.documentElement.lang = lang
  const tour = $('tourLink')
  if (tour) {
    tour.textContent = lang === 'es' ? 'Guía de Puerto Ordaz ↗' : 'Puerto Ordaz guide ↗'
    tour.href = tour.dataset.root + (lang === 'es' ? 'guia/' : 'en/guide/')
  }
  $('lang').innerHTML = languageLabel() + (typeof musicButton === 'function' ? musicButton() : '')
  $('lang').ariaLabel = lang === 'es' ? 'Idioma' : 'Language'
  $('lang').title = lang === 'es' ? 'Cambiar a inglés (L)' : 'Switch to Spanish (L)'
  for (let [node, label] of fixedLabels) node.nodeValue = tr(label)
  $('hud').querySelector('.gear').ariaLabel = tr('Settings')
}
applyLanguage()
