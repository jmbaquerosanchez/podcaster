# La versión con SSR

La rama `ssr` es una alternativa a la app de `main`: la misma aplicación, optimizada con renderizado en el servidor. No tiene que cumplir los requisitos de la prueba técnica, que ya cumple `main`.

Cuánto se gana, qué se pierde y cuándo elegiría cada una está en el [README](../README.md). Aquí está cómo se ha hecho, fase a fase, y por qué así.

## Objetivo

En `main`, el HTML llega vacío. La primera portada espera a que se descargue el JavaScript, a que Apple responda y a que React pinte el listado. Con SSR, el HTML llega con el listado ya pintado y sale de la CDN de Vercel, así que esas esperas desaparecen, salvo para quien entra cuando la CDN aún no tiene la página.

La meta era un LCP en móvil por debajo de 2 segundos, y las tres vistas la cumplen.

## Punto de partida

Medido el 28 de diciembre de 2026 en <https://podcaster-tau.vercel.app>, con Lighthouse en móvil. Cada valor es la mediana de tres pasadas.

| Vista | Nota | FCP | LCP | TBT | JavaScript | Total |
|---|---|---|---|---|---|---|
| Listado | 95 | 1006 ms | 2858 ms | 71 ms | 103 kB | 378 kB |
| Podcast | 97 | 1010 ms | 2687 ms | 4 ms | 103 kB | 165 kB |
| Episodio | 94 | 1015 ms | 3040 ms | 6 ms | 103 kB | 165 kB |

Se repite con cualquier dirección, y tarda unos dos minutos:

```sh
npm run measure -- https://podcaster-tau.vercel.app
```

Los valores cambian de una medición a otra, unos 100 ms en el LCP. Las dos versiones se comparan desde el mismo ordenador, seguidas y sin nada más en marcha.

## Fases

Cada paso es un PR hacia `ssr` y deja una app completa.

| Fase | Qué cambia | Se cierra cuando | Estado |
|---|---|---|---|
| 0 | La medición y el punto de partida | Se repite con un comando | Hecha |
| 1 | React Router en modo framework, alrededor de la app actual | En Vercel, la segunda petición sale de la CDN y la app funciona sin bloqueos de la CSP | Hecha |
| 2 | Las rutas pasan al servidor: el listado, después podcast y episodio, y al final se borra lo que sobra | Las vistas se leen enteras sin JavaScript | Hecha |
| 3 | Las cachés: qué se ve con Apple caído y cuánto pesan los datos | Con Apple caído se ven las páginas ya guardadas | Hecha |
| 4 | Filtro en la URL, listado en memoria, vuelta atrás a la misma posición y paso inmediato de un podcast a sus episodios | De un podcast a un episodio no se piden datos, y la vuelta atrás cumple [lo de abajo](#la-vuelta-atrás-en-la-fase-4) | Hecha |
| 5 | El título, la descripción y la imagen de cada página, para los buscadores y la vista previa al compartir | Llegan en el HTML, sin JavaScript | Hecha |
| 6 | La comparación con `main`, en el README, y las notas de móvil obligatorias en la CI | Las dos versiones publicadas están medidas seguidas, y la CI falla si el móvil baja de 95 | Hecha |

### Lo que cuesta la fase 1

La fase 1 es solo el marco mínimo para usar SSR, y por sí sola empeora un poco la carga: cada vista descarga 133 kB de JavaScript en vez de 101, porque el modo framework añade el suyo. Medido con `npm run lighthouse`, que usa las respuestas fijas de los tests, el LCP en móvil sube entre 65 y 190 ms. En la fase 2 tiene que bajar, porque el contenido deja de esperar al JavaScript, y parte de él, como DOMPurify, pasa al servidor.

Desplegada, la fase 1 quedó igual que `main` en LCP. Medido el 29 de diciembre de 2026 en móvil, con la mediana de tres pasadas:

| Vista | LCP `main` | LCP fase 1 | Nota `main` | Nota fase 1 |
|---|---|---|---|---|
| Listado | 3036 ms | 2917 ms | 94 | 92 |
| Podcast | 2696 ms | 2734 ms | 96 | 96 |
| Episodio | 3089 ms | 3207 ms | 93 | 93 |

### Qué cambia con el listado en el servidor

- **El HTML llega con las 100 tarjetas.** El navegador ya no pide el listado a Apple ni pinta un esqueleto. Sin JavaScript se lee entero; lo que no funciona es escribir en el filtro.
- **Si Apple falla**, la página llega con su título y la frase de error, con estado 500 y sin que nadie la guarde.
- **Al volver al listado desde otra vista**, el navegador pide los datos al servidor. Desde la fase 4, solo si los que tiene son de hace más de 5 minutos. Hasta que llegan, la vista anterior sigue en pantalla. Si la espera pasa de 200 ms, sale una barra en el borde de arriba de la ventana y se anuncia «Loading» a los lectores de pantalla. Si no hay conexión, aparece la frase de error.
- **Las 24 horas en `localStorage` desaparecen**, y con podcast y episodio también. De no pedir los datos cada vez se encarga la CDN.
- **Lo que se escribe en el filtro antes de que llegue el JavaScript se aplica después.** Con SSR el campo ya está en la página, y React no se entera por su cuenta de lo que tiene escrito.

Medido en Vercel el 29 de diciembre de 2026, en móvil y con la mediana de tres pasadas. `main` y esta versión se midieron seguidas:

| Vista | LCP `main` | LCP ahora | Nota `main` | Nota ahora | JS `main` | JS ahora |
|---|---|---|---|---|---|---|
| Listado | 3026 ms | 1696 ms | 94 | 99 | 103 kB | 115 kB |
| Podcast | 2718 ms | 2730 ms | 95 | 96 | 103 kB | 133 kB |
| Episodio | 2944 ms | 3136 ms | 95 | 93 | 103 kB | 133 kB |

El listado ya cumple la meta de 2 segundos. Podcast y episodio siguen como en la fase 1, porque en ese momento todavía los pintaba el navegador.

### Qué cambia con podcast y episodio en el servidor

- **El HTML llega con todo**: el podcast, su descripción, la tabla de episodios y, en un episodio, su texto y su reproductor. El navegador ya no le pide datos a Apple en ninguna vista.
- **Sin JavaScript se lee entero.** En móvil, la descripción del podcast sale completa, porque el botón que muestra el resto no funcionaría.
- **Un podcast o un episodio que no existe responde 404**, y también cualquier dirección que no sea de la app. Si falla Apple, 500. En los dos casos se ve lo mismo que en `main`.
- **Si solo falla el listado**, el podcast sale sin su descripción, y la CDN lo guarda cinco minutos en vez de una hora.
- **Las fechas son siempre las de Madrid.** El servidor no sabe en qué zona horaria está el usuario, y la página es la misma para todos. El momento exacto va en `<time dateTime>`.
- **Al cambiar de vista, los datos se piden al servidor.** De un podcast a sus episodios no hace falta, porque ya vienen con él, y desde la fase 4 es inmediato, como en `main`.
- **En móvil queda un hueco de una línea debajo de una descripción corta.** Es el sitio del botón «Show more»: el servidor no puede saber si hará falta, y si apareciera después movería los episodios.

Medido en Vercel el 30 de diciembre de 2026, en móvil y con la mediana de tres pasadas. `main` y esta versión se midieron seguidas:

| Vista | LCP `main` | LCP ahora | Nota `main` | Nota ahora | JS `main` | JS ahora |
|---|---|---|---|---|---|---|
| Listado | 3068 ms | 1853 ms | 94 | 99 | 103 kB | 116 kB |
| Podcast | 2704 ms | 1577 ms | 96 | 100 | 103 kB | 116 kB |
| Episodio | 2996 ms | 953 ms | 95 | 100 | 103 kB | 116 kB |

Las tres vistas cumplen la meta de 2 segundos. En el episodio, lo más grande que se ve es su texto, que ya viene en el HTML; en las otras dos es una portada, que hay que descargar aparte.

### Qué cambia con las cachés

- **Con Apple caído se siguen viendo las páginas que la CDN ya tiene**, hasta una semana. El primer día salen al instante. Después, la CDN pregunta antes al servidor, así que si Apple ni siquiera contesta, cada visita espera 5 segundos y luego ve la copia. Cuando Apple vuelve, la página se renueva sola.
- **Una página que la CDN no tiene** sigue dando la frase de error.
- **Los datos que se piden al cambiar de vista viajan comprimidos**, y pesan menos que la página entera:

| Vista | Datos, antes | Datos, ahora | Su página |
|---|---|---|---|
| Listado | 25,3 kB | 8,9 kB | 13,2 kB |
| Podcast | 24,6 kB | 9,5 kB | 11,7 kB |

Comprobado en Vercel el 30 de diciembre de 2026, con una rama de prueba que simulaba la caída y acortaba los tiempos de la caché a segundos. Se probaron un error 500, un 502 y un Apple que tarda 5 segundos en fallar.

### La vuelta atrás en la fase 4

En `main`, toda vista empieza desde arriba y con el foco en su título, también al volver atrás. Aquí sigue siendo así al pulsar un enlace, pero con los botones Atrás y Adelante del navegador:

- La vista aparece en la posición en la que estaba.
- El foco va al enlace que se abrió, para que coincida con lo que se ve. Si ya no está, o si desde esa vista no se abrió ninguno, la vista empieza desde arriba y con el foco en el título.
- Se anuncia el nombre de la vista, porque el foco ya no pasa por el título.

Los tests de navegador comprueban la posición, el foco y el texto que se anuncia. Que se oye bien se comprobó a mano con un lector de pantalla.

### El filtro en la URL

- **`/?q=rock` se puede guardar o compartir**, y llega del servidor ya filtrada. El filtro sigue puesto al recargar y al volver atrás. En `main` se pierde al recargar.
- **El enlace «Podcaster» lleva siempre al listado entero.** En `main` conserva el filtro.
- **Escribir no pide nada al servidor**, porque el navegador ya tiene los 100 podcasts. El botón Atrás sale del listado, en vez de ir letra a letra.
- **La CDN guarda una copia por cada filtro**, así que el primero que abre directamente una dirección con uno espera a Apple.

### La vista previa al compartir

En `main`, el HTML de todas las páginas dice «Podcaster», y el título de cada una lo pone después el JavaScript. Las apps que enseñan una vista previa del enlace no suelen ejecutarlo, así que todas salen iguales. Aquí cada página llega con los suyos:

| Página | Título | Descripción | Imagen |
|---|---|---|---|
| Listado | «Top music podcasts» | Una frase fija | No lleva |
| Podcast | Su nombre | La suya. Apple solo la da con el listado, así que un podcast de fuera lleva una frase con su nombre y su autor | Su portada |
| Episodio | Su nombre | La suya, sin las etiquetas HTML. Si no tiene, una frase con su podcast y su autor | La portada del podcast |

La descripción se corta a los 200 caracteres. Una página de error o que no existe solo lleva título.

## Cómo está hecho

| Archivo | Qué hace |
|---|---|
| [src/root.tsx](../src/root.tsx) | El documento HTML de todas las páginas. Sustituye a `index.html` |
| [src/routes.ts](../src/routes.ts) | Las rutas |
| [src/routes/](../src/routes/) | Lo que atiende cada ruta. Es una capa nueva, que puede importar de `domain`, de `ui` y, para lo que carga el servidor, los `*.server.ts` de `data` |
| [src/routes/cachePolicy.ts](../src/routes/cachePolicy.ts) | Cuánto guarda la CDN cada respuesta |
| [src/routes/podcastDetail.tsx](../src/routes/podcastDetail.tsx) | Los datos y el estado de podcast y episodio, que comparten la misma respuesta de Apple. Sus dos vistas van en rutas dentro de esta |
| [src/data/topPodcasts.server.ts](../src/data/topPodcasts.server.ts), [src/data/podcastDetail.server.ts](../src/data/podcastDetail.server.ts) | Lo que carga el servidor |
| [src/data/apple/cleanHtml.server.ts](../src/data/apple/cleanHtml.server.ts) | Limpia el HTML de las descripciones de los episodios |
| [src/entry.server.tsx](../src/entry.server.tsx) | Pinta la página en el servidor, calcula su CSP y pone el tipo de los datos |

### Decisiones

- **El título y la vista previa los pintan las propias vistas**, con los `<title>` y `<meta>` de React 19, que los lleva a la cabecera ([ViewHeading.tsx](../src/ui/components/ViewHeading/ViewHeading.tsx) y [SharePreview.tsx](../src/ui/components/SharePreview/SharePreview.tsx)). React Router lo recomienda en lugar de su `meta`, y así una página de error o que no existe lleva también su título sin repetir en la ruta qué se está viendo.
- **La imagen de la vista previa va en JPEG**, y no en el WebP que usan las vistas, porque no está claro que lo admitan todas las apps. Es la portada de 600 px que da Apple: la más pesada de los 100 podcasts son 215 kB.
- **No hay sitemap, datos estructurados ni portadas de varios tamaños.** El LCP en móvil ya baja de 2 segundos, en móvil las portadas apenas pesarían menos y la app no busca visitas desde los buscadores.
- **React Router 7 y no 8.** `@vercel/react-router`, la integración con Vercel, todavía no admite la 8. Sus paquetes van con la versión exacta, porque tienen que coincidir.
- **La CSP lleva el hash de cada script, y no un nonce.** React Router escribe scripts dentro del HTML, y la CSP tiene que permitir esos y ningún otro. Un nonce tendría que cambiar en cada visita, y la CDN entrega la misma página a todos. El que aparece en `entry.server.tsx` no sale del servidor: marca los scripts de React Router para saber cuáles llevan hash, y se borra antes de responder.
- **El navegador no puede pedir datos a Apple.** Solo lo hace el servidor, así que la CSP solo deja al navegador pedir datos a la propia app.
- **En desarrollo no hay CSP**, porque el servidor de Vite escribe sus propios scripts y estilos. Los tests de navegador la comprueban con la build de producción.
- **Un archivo que no existe en `/assets` responde 404** desde una ruta propia, y nadie lo guarda. Sin ella, la ruta comodín devolvería una página con estado 200.
- **El `loader` de un podcast lanza el error, y el del listado lo devuelve.** En los dos casos la página conserva su título y su cabecera, y la ruta decide el estado y la caché. La diferencia es qué hace después el navegador: entre un podcast y sus episodios no pide nada si ya tiene los datos, y un error devuelto contaría como datos, así que seguiría a la vista con Apple ya recuperado.
- **El filtro cambia la URL sin navegar**, con `history.replaceState` ([useFilterText.ts](../src/ui/hooks/useFilterText.ts)). Con `setSearchParams`, React Router vuelve a pintar los 100 enlaces en cada letra, y cambia la URL un poco después: si el campo depende solo de ella, al escribir rápido se pierden letras.
- **El listado que llega en la página se guarda desde la vista, y no con `clientLoader.hydrate`.** React Router trata esa opción como una navegación: apunta la posición, y al terminar vuelve a ella. Si el usuario bajaba mientras cargaba el JavaScript, la página retrocedía de golpe.
- **El servidor espera a Apple 5 segundos como mucho.** Sin un límite, si Apple no contesta, el usuario mira una página en blanco hasta que Vercel corta la función. Al pasarse, sale la vista de error con un 500 que nadie guarda.
- **La CDN guarda un 404 cinco minutos**, y no una hora como lo demás. Basta para que muchas visitas seguidas a un enlace roto le cuesten a Apple una sola petición, y un episodio recién publicado no sale como inexistente durante horas. Pasado ese tiempo la CDN vuelve a preguntar antes de responder, sin enseñar la copia vieja mientras tanto.
- **Los datos se envían como `text/plain`.** React Router los manda como `text/x-script`, un tipo que Vercel no comprime. El navegador los lee igual, porque no mira el tipo.
- **El navegador no guarda los datos con `max-age`.** Ese tiempo cuenta desde que el servidor generó la copia, y no desde que llega: con 5 minutos, una copia que ya lleva 20 en la CDN llega caducada. Con más tiempo, después de un despliegue podría haber datos viejos con código nuevo. Por eso el listado se guarda 5 minutos en la memoria de la página, que se vacía al recargar ([src/routes/main.tsx](../src/routes/main.tsx)).
- **Los datos de un podcast no se precargan al apuntar a su tarjeta.** Vercel solo envía al navegador `max-age=0`, así que Chrome no reutiliza lo precargado y el clic lo vuelve a pedir. Solo se ganaría tiempo en un podcast que la CDN no tiene, a cambio de más peticiones, y en móvil, de una por cada barrido del dedo sobre una tarjeta. Lo que sí se descarga antes es el código de las vistas que están a un clic, que pesa muy poco. Si faltara al perder la conexión, saldría la página de error del navegador en vez de la frase de la app. Por eso la ruta del podcast tiene un `clientLoader` que solo llama al servidor: con él, React Router precarga el código y no los datos.
- **No hay una caché de los datos de Apple en el servidor.** Solo ayudaría a quien abre una página que la CDN no tiene, que ya responde en menos de un segundo, y habría que mantenerla dentro de los límites del plan gratuito de Vercel. Se volverá a mirar si Apple empieza a rechazar peticiones, por ejemplo cuando los buscadores recorran todos los episodios.
- **`sanitize-html` en lugar de DOMPurify**, que en Node necesita simular un navegador. Se probaron los dos con los casos de los tests y con 1133 descripciones reales, que hoy llegan todas sin etiquetas, y dan el mismo resultado. El HTML se limpia antes de salir del servidor, así que el navegador no descarga ninguna librería para eso.
- **Las librerías del servidor van dentro de su build**, salvo React y React Router. `sanitize-html` carga otra librería de una forma que Node permite y Vercel no, y la primera versión publicada con ella no arrancaba: todas las páginas daban 500. Los tests del servidor se ejecutan ahora con esa misma restricción.
- **Las descripciones no viajan en la página del listado**, que no las muestra. Todo lo que devuelve un `loader` es público y pesa. Las de los episodios sí viajan en la página del podcast, unos 7 kB comprimidos en un podcast normal, porque con ellas se abre un episodio sin pedir nada.
- **React va en un archivo aparte del código de la app**, y lo que comparten varias rutas, en otro ([vite.config.ts](../vite.config.ts)). Por defecto salía un archivo por cada combinación de rutas: más peticiones y peor comprimidas.
- **En los tests de navegador, cada worker sirve la app dentro de su propio proceso** ([e2e/fixtures.ts](../e2e/fixtures.ts)). Un test puede así decidir qué responde Apple también al servidor, sin afectar a los que van en paralelo.
- **El servidor está en París (`cdg1`)**, por donde entran a Vercel las visitas desde España. Por defecto estaría en Estados Unidos.
