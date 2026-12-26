# ¿Por qué cambia el apoyo?

[Abre la Alcaldía](https://inojosacs.github.io/puerto-ordaz-play/#alcaldia) y pausa el reloj. Cada decisión actualiza el pronóstico. Los números grandes son los valores actuales. Las barras avanzan hacia la proyección. Cada cierre aplica los resultados y actualiza la caja. Para ganar necesitas resolver al menos seis casos y cerrar tres meses seguidos con los cuatro indicadores en 65 o más y sin deuda. Puedes seguir jugando.

## Haz una prueba

Con una ciudad nueva, sube el transporte de $2M a $4M. La movilidad prevista pasa de 46 a 50 y el saldo mensual baja $2M. Abre **Cómo se calcula el apoyo**. El aporte de movilidad pasa de 15 a 16. Vuelve al presupuesto inicial y cambia solo la tasa de impuestos. Compara cuánto ganas y cuánto apoyo pierdes.

## De los servicios al apoyo

El [modelo](../game/policy.js) usa supuestos ficticios. Todos los términos se redondean por separado y los indicadores se mantienen entre 0 y 100.

```text
objetivo de apoyo = 31
  + redondear(0,22 × salud prevista)
  + redondear(0,32 × movilidad prevista)
  + redondear(0,23 × seguridad prevista)
  − penalización por impuestos
  − riesgo por apuestas y crimen
  + feria + confianza
```

Con los presupuestos iniciales, los servicios van hacia 49, 46 y 73. El objetivo de apoyo es 31 + 11 + 15 + 17 − 17 = 57. El apoyo parte en 63 y cierra en 61. Cada mes se recorre un cuarto de la distancia al objetivo, redondeado hacia arriba en magnitud, hasta ocho puntos.

| Decisión | Efecto mensual |
| --- | --- |
| Impuestos de 6%, 10% o 15% | Recaudación base de $9M, $13M o $18M. Penalización de 0, 17 o 40 puntos al objetivo de apoyo. |
| Hospital de $0M, $3M o $6M | La salud tiende a 27, 58 u 89. En el pico de demanda, resta 12. |
| Transporte de $0M, $2M o $4M | La movilidad tiende a 23, 57 o 91. La lluvia resta 13. |
| Permitir apuestas | +$3M. Reduce los objetivos de salud, seguridad y apoyo en 7, 25 y 5. |
| Tolerar crimen | +$5M de ingreso y $1M de ahorro. Reduce el objetivo de seguridad de 76 en 51 y el de apoyo en 12. |

Si bajas un servicio desde su presupuesto máximo y después lo restableces, recuperar los turnos toma un mes. Durante ese primer mes de vuelta al máximo, el indicador solo puede subir un punto por el presupuesto. Las respuestas a casos tienen efectos inmediatos aparte.

La feria añade cinco al objetivo de apoyo. Las decisiones vecinales cambian la confianza entre −20 y +12. Si vence un caso, el indicador anunciado pierde diez puntos. Un cierre en deuda resta dos a cada indicador.

## La caja

Los gastos fijos son $6M. Tener ambos servicios al máximo cuesta $2M adicionales. Las obras de Paseo Caroní añaden $2M mientras duren. Cada 30 puntos de apoyo aportan $1M. Por debajo de 60 se pierde $1M por cada dos puntos faltantes o fracción, hasta $7M. Cada tercer cierre consecutivo que cumple la meta genera un bono de $3M para el mes siguiente.

Los cobros y pagos de los casos se hacen al instante. Antes de avanzar al caso siguiente, el juego simula los cierres pendientes con tus políticas y muestra la caja y la racha previstas.

[Prueba la explicación de Ollama](ollama.md) y contrástala con estos cálculos.
