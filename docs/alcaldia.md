# Cómo gobernar Wayana

[Abre Alcaldía](https://inojosacs.github.io/puerto-ordaz-play/#alcaldia) sobre Alta Vista. Ajusta el presupuesto y mira **Hoy → Próximo mes**. Pulsa **+1 mes** o espera 15 segundos. Para ganar, mantén cinco estrellas vecinales activas, 70% de apoyo o más, caja sin deuda e ingresos que cubran los gastos durante tres cierres seguidos. La racha cuenta al cerrar el mes. Después puedes seguir jugando. La partida se guarda en este navegador.

## Peticiones y noticias

Toca el mensaje de un vecino para visitar su sector y encontrar el control que más le afecta. Cada petición tiene tres meses. Toca **★** para elegir la próxima petición o revisar los bonos. Las estrellas adicionales cuentan para completar los seis barrios. La proyección del mensaje indica cuándo llegas a la meta con ese presupuesto o cómo cerrarías el último mes. Junto al control destacado verás el pronóstico y un aviso si el máximo se queda corto. Pulsa **Ver pista** para consultar un ajuste que alcanza la meta. Esta estimación mantiene los demás controles fijos y no anticipa noticias. Las cifras de la fila comparan hoy con el próximo cierre.

Cumplir una petición da una estrella y un aporte de $1M al mes a partir del siguiente cierre. Puedes cobrar hasta $6M por mes en total. Si el servicio falla durante dos cierres seguidos pierdes la estrella y el aporte hasta recuperar el nivel. Antes de perder una estrella en campaña puedes revisar el presupuesto, aceptar la pérdida o pagar $4M de la reserva para ganar un mes de gracia una vez por mandato. Si vence una petición sin cumplir, el apoyo baja dos puntos y la petición vuelve a la cola.

A partir del mes 3, cada cuatro meses surge una noticia durante la campaña. El tiempo se detiene hasta que elijas una respuesta. El costo es único. El cambio inmediato de un indicador se propaga en los meses siguientes. Los pronósticos se actualizan después de decidir. La primera vez que alcances dos cierres consecutivos, habrá un debate en la Plaza del Hierro. El debate tiene prioridad sobre una noticia que coincida ese mes. Las noticias normales muestran el apoyo previsto si mantienes el presupuesto. En el debate ves el costo, la caja restante y los efectos directos de cada opción. Pulsa **Ver apoyo proyectado** para comparar las encuestas. Puedes ajustar el presupuesto antes del cierre.

## Un experimento de 30 segundos

Pausa una ciudad nueva. En **Subsidios**, pasa el transporte público de $4M a $6M. Observa el trayecto previsto y el saldo. Con los valores iniciales, el viaje baja de 41,4 a 39,1 minutos en la proyección y el saldo del mes pasa de +$3,4M a +$1,4M. Pulsa **Deshacer** para comparar. Prueba ahora a subsidiar más gasolina y observa qué pasa con el tráfico.

## Qué puedes decidir

| Control | Consecuencia en el juego |
|---|---|
| Salud | Mejora la esperanza de vida. También influyen los apagones, el agua, los homicidios y el tiempo de respuesta de bomberos. |
| Educación | Aumenta la alfabetización poco a poco. Los cortes de luz la dificultan. |
| Policía | Reduce robos y homicidios. La economía y la alfabetización también influyen en la seguridad. |
| Bomberos | Reduce los minutos de respuesta a incendios. El mal estado de las calles retrasa la llegada. |
| Transporte público y vialidad | Más buses y mejores vías acortan los trayectos. El tráfico desgasta las calles. |
| Electricidad, agua y gasolina | Cada 20 puntos de subsidio cuestan $1M al mes. Mejoran la continuidad eléctrica, la disponibilidad de agua o el acceso a combustible. Gasolina más barata aumenta el tráfico. |
| Impuestos | Recaudan según la actividad económica. Una tasa alta reduce el apoyo y la actividad. |
| Tolerancia al crimen organizado | Añade hasta $5M al mes. Empeoran los robos, los homicidios, el apoyo y la economía. |
| Apuestas | Generan $3M al mes y atraen visitantes. También suben los robos. |
| Fronteras | Abrirlas aumenta los visitantes y permite nuevas llegadas en función de la calidad de vida. También aumenta la presión sobre el transporte y el gasto. |

## Cómo se calculan los resultados

Abre **Datos** para consultar los 14 indicadores. Los robos y homicidios se expresan por 100.000 habitantes al mes y los apagones en horas mensuales. Son reglas ficticias, sin valor predictivo para Venezuela.

El [modelo](../game/policy.js) calcula primero vías, servicios y tiempos de respuesta. Después calcula educación, seguridad y salud. De ahí salen la calidad de vida, la demanda de nuevos residentes, el turismo, la actividad económica y el apoyo. El indicador de llegadas mide demanda mensual, sin simular un censo acumulado.

La calidad de vida combina seguridad (23%), salud (19%), vías (18%), agua (12%), movilidad (13%) y suministro eléctrico (15%). Los turistas se acercan gradualmente a una cantidad que crece con esa calidad. Los visitantes dejan ingresos y aumentan el tráfico del siguiente mes. No hay un botón para subir el turismo.

El apoyo recorre cada mes el 45% de la distancia hacia su objetivo. En **¿Cómo funciona?** puedes inspeccionar cada aporte con tus valores actuales. La suma se limita al intervalo de 0 a 100.

```text
Objetivo de apoyo =
  0,17 × salud + 0,32 × (alfabetización − 70)
  + 0,19 × seguridad + 0,15 × movilidad
  + 0,08 × agua + 0,06 × acceso a gasolina + 0,25 × economía
  + 19 − 0,5 × horas de apagón
  − 1,5 × tasa de impuestos − 0,1 × tolerancia al crimen − deuda penalizada
```

La caja suma ingresos y resta gastos en millones de dólares ficticios. Los ingresos incluyen $10M de transferencias, impuestos, turismo y políticas opcionales. El gasto incluye $5M fijos, los seis presupuestos, los subsidios y la atención a las nuevas llegadas. Cerrar en negativo perjudica los servicios.

Cuando mejora la economía, las fachadas se ven más cuidadas y aparecen más autos de gama alta en la vista aérea. El gobierno no requiere construir edificios. El modo de construcción sigue disponible en **•••** con una partida independiente. Las partidas de la versión anterior se conservan en otra clave y no se importan a este modelo.

[Aprende a conectar Ollama](ollama.md) para contrastar las explicaciones de un modelo local con el pronóstico del juego.
