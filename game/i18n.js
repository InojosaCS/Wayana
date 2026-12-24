let lang = 'es'
try {
  if (localStorage.getItem('pzo.language') === 'en') lang = 'en'
} catch {}
const spanish = new Map()
function pair(a, b) {
  spanish.set(a, b)
}
pair('Drive Alta Vista', 'Recorrer Alta Vista')
pair('Carrera Guri · V — Camera', 'Carrera Guri · V — Cámara')
pair(
  'When driving, press V to switch between chase and hood views.',
  'Al conducir, pulsa V para alternar entre la vista trasera y la del capó.'
)
pair('Decision needed', 'Decisión pendiente')
pair('Decide', 'Decidir')
const votesES =
  `Apagón en Unare|Alcalde, se quemó otro transformador. En la panadería ya está creciendo la masa y las bombas de agua están paradas. ¿Cómo recuperamos la luz?|Reconstruir la subestación|Los hornos vuelven a calentar. Un circuito aparte mantiene las bombas encendidas.|Alquilar plantas eléctricas|Vuelve la luz, pero el contrato de combustible vence el próximo trimestre.|Rotar los cortes|Con un horario, los comercios pueden organizarse. Varios cierran temprano.
Se rompió una tubería en Alta Vista|La avenida está inundada. Podemos abrir toda la cuadra o usar la vieja conexión mientras trabajamos.|Cambiar la tubería completa|Llega agua limpia al ambulatorio. Los autobuses se desvían para evitar la zanja.|Reparar la rotura|Se seca la avenida. En los pisos altos aún falta presión.|Pedir cisternas prestadas|Los vecinos hacen cola con tobos y las cisternas bloquean la parada.
El último bus sobre el Caroní|Mi última vuelta sale diez minutos antes del cambio de turno. Manejo vacío y los trabajadores se van a pie.|Abrir una ruta nocturna|Ahora salen autobuses llenos al finalizar cada turno.|Retrasar la última salida|Los trabajadores alcanzan el bus. Otros pasajeros esperan un poco más.|Dejarlo en manos de las empresas|Una planta contrata una camioneta. Los contratistas siguen a pie.
Medicinas en hielo|La nevera del ambulatorio es más vieja que mis pasantes. Otro apagón y perdemos las vacunas de un mes.|Instalar refrigeración solar|La nevera aguanta su primer apagón.|Llevar las dosis al hospital|Las dosis están a salvo, pero la camioneta pasa toda la mañana en la calle.|Confiar en la red actual|El personal vigila la temperatura toda la noche.
Empleo en Matanzas|Mi hija terminó el curso de soldadura. La planta pide experiencia. ¿Dónde consigue ese primer año?|Pagar pasantías|Los pasantes cobran su primer sueldo y se llenan los negocios de la entrada.|Prestar herramientas|Los nuevos soldadores pueden aceptar trabajos pequeños.|Alquilar el salón de formación|El alquiler ayuda a la alcaldía. El próximo curso se queda sin salón.
Lluvias en la ribera|La tormenta arrastró basura a la toma de Cachamay. La mitad de los niños en consulta vienen de la misma cuadra.|Mejorar los filtros|Las rejillas atrapan los residuos antes de que lleguen a las tuberías.|Repartir filtros de agua|Los primeros filtros llegan a las escuelas y los ambulatorios.|Cerrar la toma para limpiarla|El agua vuelve limpia tras dos días de corte.
Energía de Macagua|Podemos conectar una segunda línea. Un gran cliente pide prioridad a cambio de pagar parte de la obra.|Reservar la línea para los vecinos|Si falla una línea, las casas siguen con luz.|Compartir con la industria|La planta abre otro turno. Las cuadras cercanas tienen respaldo parcial.|Vender la capacidad|La línea va directo a la planta. Los vecinos ven cómo levantan las torres.
Partido en Cachamay|La gente sale del estadio, el puente está lleno y mis pasajeros de siempre no logran volver a casa.|Construir un intercambiador|Aficionados y pasajeros tienen áreas de embarque separadas.|Ofrecer transporte especial|La multitud se dispersa antes del turno de la noche.|Cobrar estacionamiento|Entra dinero a la alcaldía. Se llenan las calles cercanas de carros.
Un médico en cada ruta|Las familias del otro extremo de Unare pasan más tiempo en el autobús que en consulta.|Enviar clínicas móviles|Una enfermera y un médico atienden en el mercado los martes.|Ampliar el horario|Los padres pueden ir a consulta al salir del trabajo.|Agrupar las citas|Las familias viajan menos, pero tardan más en conseguir cita.
Espacio para los vendedores|Los puestos de arepas del terminal tienen clientes fieles, pero necesitan lavaplatos y espacio para descargar.|Construir un mercado techado|Los puestos abren bajo techo y con agua corriente.|Delimitar los puestos|Hay espacio para vender y vuelve a funcionar la parada.|Subastar los puestos|Unos pocos comerciantes se quedan con casi todos los puestos.
Fugas en Los Olivos|Según los medidores entra el doble del agua que sale por los grifos.|Reemplazar las tuberías|Vuelve la presión en la parte alta. Las cuadrillas cierran las zanjas.|Formar una brigada de fugas|Los vecinos detectan tres fugas ocultas en una semana.|Bajar la presión por la noche|Las bombas gastan menos luz pero los tanques de los techos no se llenan.
Colapso vial en el aeropuerto|Un camión varado en la avenida Guayana hizo que perdiéramos dos vuelos. Hay un canal lleno de huecos.|Repavimentar la avenida|Camiones y autobuses vuelven a circular por Unare.|Reparar el peor tramo|Nuestra ruta más concurrida vuelve a cumplir el horario.|Desviar los camiones|Los pasajeros llegan a tiempo. La carga da una vuelta larga.
El turno de noche se queda a oscuras|La entrada de emergencia está a oscuras. Mis enfermeras caminan juntas alumbrándose con los teléfonos.|Instalar alumbrado solar|Todo el recorrido se ilumina al anochecer.|Reparar el circuito del ambulatorio|La entrada tiene luz, pero el camino sigue oscuro.|Pedir lámparas prestadas|El vigilante coloca lámparas junto al portón.
Que se queden las enfermeras|Dos de nuestras mejores enfermeras piensan irse. Se quedarían si hubiera una guardería durante los turnos.|Abrir una guardería|Las enfermeras vuelven y la guardería contrata a vecinos.|Flexibilizar los horarios|El nuevo horario permite que ambas se queden.|Traer personal de otras zonas|El servicio sigue abierto, con gente distinta cada semana.
Un taller para Unare|Nuestros mecánicos esperan semanas por los repuestos. En un galpón vacío podría funcionar una cooperativa.|Financiar un taller de repuestos|Los aprendices envían las primeras piezas al terminal.|Organizar un intercambio|Tres autobuses vuelven a circular en una semana.|Alquilar el galpón|Entra el alquiler, pero los mecánicos siguen esperando.
La última promesa|Los consejos comunales llegaron para la última votación del presupuesto. ¿Qué le dejamos a la próxima gestión?|Apoyar el servicio más débil|Las cuadrillas van al servicio más rezagado.|Financiar mantenimiento en toda la ciudad|Cada dependencia conserva una cuadrilla de guardia.|Hacer una auditoría pública|Los vecinos revisan las cuentas bolívar por bolívar.`.split(
    '\n'
  )
stories.forEach((row, i) => {
  const words = votesES[i].split('|')
  pair(row[2], words[0])
  pair(row[3], words[1])
  row.slice(4).forEach(([n, , , r], j) => {
    pair(n, words[2 + 2 * j])
    pair(r, words[3 + 2 * j])
  })
})
const politicsES =
  `Las familias de Unare trajeron la comida que se les dañó a la Plaza del Hierro. Exigen un horario para los cortes de luz.
Un proveedor ofrece pagar los afiches de tu campaña si le das a su primo el contrato de agua sin licitación.
Mariela Soto, dirigente del transporte, está en la radio. Dice que el aumento del pasaje les costará una semana de sueldo a los trabajadores.
El personal del hospital muestra cavas vacías frente a emergencia. Una emisora pregunta por qué no llega la insulina.
Rafael León, candidato empresarial, quiere un convenio de empleo con las siderúrgicas. Su lista de aprendices no admite postulaciones públicas.
Los vecinos trancaron la entrada del parque por el agua turbia. Exigen los resultados de laboratorio.
Un contratista eléctrico envió la misma factura dos veces. El director de finanzas quiere que firmes ambas antes de que venza el aporte.
Soto convocó un acto frente al estadio. Pide a sus seguidores que lleven los colores de su ruta de transporte.
El consejo comunal reservó todas las sillas de la reunión. Piden un médico para el turno de noche.
Los vendedores denuncian que los mejores puestos son para amigos de la oficina de permisos. Un funcionario te ofrece una parte del cobro.
León recoge firmas frente al centro comercial para bajar los impuestos. Dice que tramitar permisos tarda más que construir.
Los choferes trancaron la vía del terminal. Exigen tapar los huecos antes de que se rompa otro eje.
Un contratista ofrece una camioneta para la campaña si aceptas la mitad de las lámparas que pagó la alcaldía.
Soto te reta a un debate en vivo sobre guarderías y turnos. Las enfermeras enviaron preguntas a la emisora.
Los mecánicos quieren usar el nuevo taller. León promete entregarlo a un solo operador si gana.
Es la última noche de campaña. Tus dos rivales transmiten desde Alta Vista mientras los voluntarios esperan instrucciones.`.split(
    '\n'
  )
topics.forEach((s, i) => pair(s, politicsES[i]))
const replyES =
  `Reunirse con los organizadores|La marcha se dispersa tras una asamblea. Soto dice que es un primer paso.
Financiar una respuesta urgente|Llegan las cuadrillas. Los organizadores levantan la tranca.
Dejar la plaza a tus rivales|Soto toma el micrófono. Los vecinos llevan sus pancartas al concejo.
Publicar la licitación|La contraloría publica los precios y nombres de los proveedores.
Rechazar la oferta|Rechazas el trato. El concejo mantiene el proceso actual.
Aceptar el soborno|Un contratista paga tu publicidad. La oposición recibe una copia del acuerdo.
Cooperar y devolver el dinero|La auditoría registra la devolución. Pierdes un patrocinante.
Publicar las actas y dejar las contrataciones|Una junta independiente se encarga de los contratos. La prensa publica las facturas.
Negar las acusaciones|Se filtran más facturas. Ambos rivales piden una investigación.
Debatir en la radio local|La audiencia conoce las tres propuestas y evalúa tu gestión.
Hacer campaña en los barrios|Los voluntarios llevan tu propuesta casa por casa.
Publicar el informe de gestión|Soto y León se reparten el tiempo al aire mientras publicas las cuentas.`.split(
    '\n'
  )
;[0, 1, 2, 3].forEach((q, j) => {
  let state = initial()
  state.q = q === 3 ? 2 : q
  if (j === 2) initPol(state).risk = 60
  responses(state).forEach(([n, , , , , , , r], i) => {
    let [a, b] = replyES[3 * j + i].split('|')
    pair(n, a)
    pair(r, b)
  })
})

const dictionary = `Replace local transformers|Cambiar los transformadores
Keep refrigerators and pumps running when the grid is under strain.|Mantén las neveras y las bombas encendidas cuando se sature la red.
Repair the pumping station|Reparar la estación de bombeo
Replace leaking seals and bring a standby pump online.|Cambia los sellos dañados y activa una bomba de respaldo.
Open a walk-in clinic|Abrir un ambulatorio
Staff a clinic for families who can’t get an appointment at the hospital.|Contrata personal para las familias que no consiguen cita en el hospital.
Add a cross-river bus|Agregar una ruta sobre el río
Run more buses over the Caroní for shift workers and students.|Más autobuses sobre el Caroní para trabajadores y estudiantes.
Fund apprenticeships|Financiar el aprendizaje
Pair young welders with experienced crews at the industrial plants.|Los soldadores jóvenes aprenden con cuadrillas de las plantas.
With the pumps still struggling after the blackout, a burst main on the avenue has cut off the last trickle of water. Mayor, we need a crew today.|Las bombas aún fallan tras el apagón y la rotura nos dejó sin agua. Alcalde, necesitamos una cuadrilla hoy.
That new cross-river route is helping, Mayor. But the last bus still leaves ten minutes before the factory shift ends.|La nueva ruta ayuda, alcalde. Pero el último bus sale diez minutos antes del fin del turno.
The new routes have cut the wait, but we have a sellout tonight. Can we get fans home without leaving commuters stranded?|Las nuevas rutas redujeron la espera, pero hoy se agotaron las entradas. ¿Cómo llevamos a todos a casa?
The power lines are reliable now, Mayor. But we still need lights on the walk to the emergency entrance.|La red es estable, alcalde. Pero falta iluminar el camino a emergencia.
A second blackout spoils the doses. Families have to rebook.|Otro apagón daña las dosis. Las familias deben pedir otra cita.
The comptroller has linked city contracts to your campaign. Soto and León have called a joint press conference.|La contraloría vinculó contratos municipales con tu campaña. Soto y León convocaron una rueda de prensa conjunta.
Soto gains when water, healthcare or transit fail. León campaigns on jobs and power. Corruption at 50% triggers an audit next quarter. Win the most votes and keep services stable.|Soto gana apoyo cuando fallan el agua, la salud o el transporte. León hace campaña por empleo y luz. Con 50% de corrupción habrá una auditoría el próximo trimestre. Consigue más votos que tus rivales y mantén los servicios estables.
Residents marched while your rivals addressed the crowd.|Los vecinos marcharon mientras tus rivales tomaban la palabra.
An unanswered audit dominates the news.|Una auditoría sin respuesta domina las noticias.
Your opponents had the airwaves to themselves.|Tus rivales acapararon la radio.
No public response|Sin respuesta pública
Volunteers collect signatures and recruit poll watchers. Campaign reach +5. Corruption −2.|Los voluntarios recogen firmas y reclutan testigos de mesa. Alcance +5. Corrupción −2.
Visit complete. Reach +5, approval +2, corruption −2.|Visita completada. Alcance +5, aprobación +2, corrupción −2.
Mayoral race|Elección municipal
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
Open politics|Ver política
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
Show all five city issues|Ver los cinco problemas de la ciudad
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
B opens City Hall. P opens politics. F answers the council call. I shows all five city issues.|B abre la alcaldía. P abre política. F responde al concejo. I muestra los problemas.
Switch camera|Cambiar cámara
Call car|Llamar al carro
Street controls|Controles
Free roam|Exploración
One optional project per quarter before the vote. Each costs $4M.|Puedes financiar una obra de $4M por trimestre antes de votar.
One optional project per quarter. Save enough for the council vote.|Una obra opcional por trimestre. Reserva fondos para la votación.
One optional project per quarter before the vote.|Una obra opcional por trimestre antes de votar.
Drag the map to explore. Zoom with the wheel or the + and − buttons.|Arrastra el mapa para explorar. Usa la rueda o los botones + y − para acercar o alejar la vista.
Each quarter, you can fund one optional project from City services before you decide the highlighted issue. Review the report to move forward.|Cada trimestre puedes financiar una obra desde la alcaldía antes de resolver el problema destacado. Revisa el informe para avanzar.
Residents move in when average services exceed 50%. Below that, they leave.|Llegan vecinos cuando el promedio de los servicios supera el 50%. Por debajo de eso, se van.
Each service below 45% costs one approval point per quarter. If all five meet that mark, you gain one.|Pierdes un punto de aprobación por cada servicio bajo el 45%. Si los cinco alcanzan la meta, ganas un punto.
Below 40%, power harms water supply and water shortages hurt healthcare. Values are fictional.|Por debajo del 40%, las fallas eléctricas afectan el agua y la falta de agua perjudica la salud. Las cifras son ficticias.
Generator rentals expire next quarter, reversing the power gain.|El alquiler termina el próximo trimestre y se pierde la mejora eléctrica.
The existing grid needs at least 50% power to protect vaccines.|La red necesita al menos 50% de electricidad para proteger las vacunas.
The council vote ends spending for this quarter.|La votación cierra los gastos del trimestre.
Generator rentals expire. Power −10.|Termina el alquiler de plantas. Electricidad −10.
Your term ends after this vote.|Tu gestión termina tras esta votación.
Annual wear reduces each service by 5.|El desgaste anual resta 5 puntos a cada servicio.
Unreliable power slows pumps. Water −2.|Las fallas de luz afectan las bombas. Agua −2.
Water shortages strain clinics. Healthcare −2.|La falta de agua afecta los ambulatorios. Salud −2.
Every service meets basic needs. Approval +1.|Los servicios cubren las necesidades básicas. Aprobación +1.
Every service met its target. Voters gave you another term in Puerto Ordaz.|Todos los servicios cumplieron la meta. Puerto Ordaz te eligió por otro período.
Your rivals took the lead or tied your vote share. You need a clear plurality.|Tus rivales te empataron o superaron. Necesitas más votos que cada rival.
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
Restart from year one|Volver al primer año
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
Open the council vote|Abrir la votación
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
Council vote|Voto del concejo
Council desk|Ir al concejo
Quarterly report|Informe trimestral
Next quarter|Próximo trimestre
Public works|Obras públicas
Project funded|Obra financiada
Return to map|Regresar
Term complete|Gestión terminada
Quarter closed|Trimestre cerrado
Crew already assigned|Cuadrilla ya asignada
Fully restored|Servicio al 100%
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
early repairs discount|descuento por reparaciones previas
transit discount|descuento por transporte
grid discount|descuento por red eléctrica
City engineer|Ingeniera municipal
Bus driver|Chofer de autobús
Physician|Médica
Move here|Mover aquí
Drag your sim or pick a place|Arrastra a tu personaje o elige un lugar
Camera|Cámara
Drive|En carro
You|Tú
Find me|Ubicarme
Drag to move your sim. Click to center.|Arrastra para mover a tu personaje. Pulsa para centrar.
Moved here|Te moviste aquí
Pick a point closer to land or a street|Elige un punto más cerca de tierra o de una calle
Enable WebGL and reload to explore the city.|Activa WebGL y vuelve a cargar la página para explorar la ciudad.
Vote share|Tus votos
Five minutes to fix the city|Cinco minutos para salvar la ciudad
Finish your term|Termina tu gestión
Unare has gone dark. The water pumps have stopped. In five minutes, Puerto Ordaz goes to the polls.|Unare se quedó sin luz. Las bombas de agua se pararon. En cinco minutos, Puerto Ordaz va a las urnas.
Keep all five services at 45% or higher.|Mantén los cinco servicios al 45% o más.
Get more votes than both rivals. A tie loses.|Supera a ambos rivales en votos. Un empate es una derrota.
Start · 5:00|Empezar · 5:00
Explore first|Explorar primero
Missed vote|Votación pendiente
The council ran out of time. The problem got worse.|Al concejo se le acabó el tiempo. El problema empeoró.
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
Fund a project before voting|Financiar una obra antes de votar
Swipe or tap a choice|Desliza o toca una opción
16 rounds. Answer the public, then decide what to fund. The clock keeps running if you leave. Missed votes hurt services.|16 rondas. Responde a la gente y elige qué financiar. El reloj sigue si sales. Los votos pendientes empeoran los servicios.
Play|Jugar
Mayor|Alcalde`
dictionary.split('\n').forEach((line) => pair(...line.split('|')))
function tr(txt) {
  if (lang !== 'es' || !txt) return txt
  let s = txt.trim()
  if (spanish.has(s)) return txt.replace(s, spanish.get(s))
  if (s.startsWith('“') && s.endsWith('”')) return '“' + tr(s.slice(1, -1)) + '”'
  if (s.startsWith('Our weakest service'))
    return (
      'El servicio más rezagado es ' +
      tr(sectors[weakest(g)]).toLowerCase() +
      ' con ' +
      g.s[weakest(g)] +
      '%. Los consejos comunales están aquí. ¿Qué le dejamos a la próxima gestión?'
    )
  if (s.startsWith('Tax revenue brings'))
    return (
      'El próximo trimestre entran $' +
      income(g) +
      'M en impuestos. La base es $3M más $1M por cada 30 puntos de empleo. El desgaste anual resta 5 puntos a cada servicio.'
    )
  if (s.startsWith('Voting first'))
    return (
      'Si votas primero, tus rivales toman la palabra y pierdes ' +
      s.match(/\d+/)[0] +
      ' puntos de aprobación.'
    )
  if (s.startsWith('Final budget'))
    return s.replace('Final budget', 'Presupuesto final').replace('Population', 'Población')
  if (/\s+·\s+/.test(s))
    return txt
      .split(/(\s*·\s*)/)
      .map((v, i) => (i % 2 ? v : tr(v)))
      .join('')
  if (s.includes('. ') && !s.startsWith('Dr. ') && !s.startsWith('C.C. '))
    return s
      .split(/(?<=\.) /)
      .map(tr)
      .join(' ')
  if (s.startsWith('Dr. ')) return s.replace('Dr. ', 'Dra. ')
  let out = txt
    .replace(/Year (\d)/, 'Año $1')
    .replace(/Q([1-4])\b/, 'T$1')
    .replace(/Quarter (\d+) of 16/, 'Trimestre $1 de 16')
    .replace(
      /Approval falls by (\d) for services below 45%/,
      'Pierdes $1 puntos de aprobación por servicios bajo el 45%'
    )
    .replace(/crews complete phase/, 'termina la fase')
    .replace('Canvassed at', 'Campaña en')
    .replace('Phase ', 'Fase ')
    .replace(' available', ' disponibles')
    .replace('Last ', 'Últimos ')
    .replace(' on foot', ' a pie')
    .replace(
      /\b(Approval|Population|Power|Jobs|Healthcare|Water|Transit|Budget|Corruption|Reach|Campaign reach|Fast travel|Free roam|Mark on map|Sound effects|Campaign stop|Canvassed|Campaign|Protest|Council vote|Mayor’s office)\b/g,
      (t) => spanish.get(t) || t
    )
  return out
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
    const expanded = popup.querySelector('details[open]')
    refreshDialog()
    if (expanded) popup.querySelector('details')?.setAttribute('open', '')
    popup.scrollTop = scroll
    popup.querySelector('.languageSwitch[aria-pressed=true]')?.focus({ preventScroll: true })
  }
}
const fixedLabels = []
for (let id of ['radar', 'touch', 'atlas', 'views']) {
  const nodes = document.createTreeWalker($(id), NodeFilter.SHOW_TEXT)
  for (let node = nodes.nextNode(); node; node = nodes.nextNode())
    if (node.nodeValue.trim()) fixedLabels.push([node, node.nodeValue])
}
function applyLanguage() {
  document.documentElement.lang = lang
  $('lang').innerHTML = languageLabel()
  $('lang').ariaLabel = lang === 'es' ? 'Idioma' : 'Language'
  $('lang').title = lang === 'es' ? 'Cambiar a inglés (L)' : 'Switch to Spanish (L)'
  for (let [node, label] of fixedLabels) node.nodeValue = tr(label)
  $('hud').querySelector('.gear').ariaLabel = tr('Settings')
}
applyLanguage()
