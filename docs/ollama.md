# Tu primer asesor de IA en Wayana

Vas a comparar dos cosas. La simulación calcula el próximo mes con reglas fijas y un modelo local intenta explicar los números. El modelo puede equivocarse. Los datos son ficticios y no describen la economía venezolana.

## 1. Prueba sin instalar nada

Abre [Alcaldía](https://inojosacs.github.io/wayana/#alcaldia). Pausa con Ⅱ. Cambia el impuesto del 10% al 15% y observa el saldo y el pronóstico de apoyo. Pulsa **¿Cómo funciona?** para consultar los aportes al apoyo. Esta explicación funciona directamente en el navegador y no requiere IA.

## 2. Instala el modelo en tu Mac

Instala y abre [Ollama](https://docs.ollama.com/macos). En Terminal descarga [Qwen 2.5 de 1.500 millones de parámetros](https://ollama.com/library/qwen2.5:1.5b) y comprueba que responde.

```sh
ollama pull qwen2.5:1.5b
ollama run qwen2.5:1.5b "Explica en una frase qué es un presupuesto."
```

La descarga usa internet. Después el modelo se ejecuta en tu computadora. Si ya tienes el proyecto, abre Terminal en la carpeta que contiene package.json y salta la clonación. Para una copia nueva necesitas Git, [Node.js](https://nodejs.org/) 18 o superior y Python 3.

```sh
git clone https://github.com/InojosaCS/Wayana-source.git
cd Wayana-source
```

## 3. Conecta la ciudad

```sh
npm ci --ignore-scripts
npm run serve
```

Deja abierta la terminal y visita [tu servidor local](http://127.0.0.1:7330/#alcaldia). Pulsa **¿Cómo funciona? → Consultar a Ollama**. Solo el servidor local ofrece este botón. El sitio público no llama a tu Mac. La primera respuesta puede tardar mientras se carga el modelo. Para detener Wayana pulsa Control+C en Terminal.

## 4. Sigue una consulta

1. En [policy.js](../game/policy.js), busca `policyForecast`. Predice los 14 indicadores. La función `tutor` envía una foto numérica del mes, políticas, saldo, indicadores e idioma a `/api/advisor`.
2. [server.cjs](../tools/server.cjs) valida la solicitud y [advisor.cjs](../tools/advisor.cjs) selecciona los datos del juego. No incluye nombres, coordenadas ni historial.
3. El mensaje `system` define cómo enseñar. El mensaje `user` lleva los datos. [Ollama recibe la consulta](https://docs.ollama.com/api/chat) por el puerto 11434. Con `stream: false` llega una sola respuesta. El juego muestra `message.content` como texto. La IA no puede cambiar las políticas.
4. Abre las herramientas de desarrollo del navegador, pestaña Red, y filtra por `advisor`. Compara la solicitud y la respuesta. Los objetos `scores` y `next` contienen los indicadores actuales y previstos.

## 5. Haz un experimento

En una partida nueva y pausada, predice qué pasará al subir transporte de $4M a $6M. Cambia solo esa opción. El saldo mensual debe bajar $2M y el trayecto previsto debe acortarse. Pide la explicación. Avanza un mes y comprueba si acertó. Si inventa cifras, conserva el cálculo del juego.

Edita el mensaje de sistema en `tools/advisor.cjs` para pedir una pregunta en vez de una explicación. Reinicia el servidor y repite el experimento. ¿Qué cambió en la respuesta? ¿Cambió el resultado del mes?

Si falla la conexión, abre Ollama, comprueba `ollama list` y revisa que entraste por 127.0.0.1 y el puerto 7330. No necesitas claves, publicar puertos ni habilitar acceso desde otros sitios.
