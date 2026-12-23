# Podcaster

Aplicación web para explorar los 100 podcasts musicales más populares de Apple y escuchar sus episodios. Es una prueba técnica de front-end: una SPA en React y TypeScript, con componentes y CSS propios, que se adapta a móvil y tiene como objetivo WCAG 2.2 AA.

- **La app desplegada**: <https://podcaster-tau.vercel.app>, para probarla sin instalar nada.
- **Las convenciones de código**: [docs/conventions.md](docs/conventions.md).

Este README está pensado para quien evalúa la prueba. La tabla de [criterios de evaluación](#criterios-de-evaluación) lleva al sitio donde se cumple cada uno, y el resto explica por qué se ha hecho así.

## Ejecutar la app

Hace falta Node 26. Con nvm, `nvm use` elige la versión que fija [.nvmrc](.nvmrc). Con otra, `npm ci` se niega a instalar ([.npmrc](.npmrc)), en vez de avisar y seguir.

```sh
git clone https://github.com/jmbaquerosanchez/podcaster.git
cd podcaster
npm ci
```

| Modo | Comando | Dirección | Assets |
|---|---|---|---|
| Desarrollo | `npm run dev` | <http://localhost:5173> | Sin minimizar, y se recargan al guardar |
| Producción | `npm run build && npm run preview` | <http://localhost:4173> | Concatenados, con un solo archivo de JavaScript, y minimizados |

El modo producción se sirve con las mismas cabeceras que el despliegue: las de seguridad, la regla de las rutas y la caché de los assets, que lee de [vercel.json](vercel.json).

Los datos se piden a `https://itunes.apple.com`, la dirección que está en [.env](.env). Para pedirlos a otra, se construye la app con la variable de entorno `VITE_API_URL`, o se pone en un `.env.local`, que git ignora. Si es de otro sitio, hay que admitirla también en el `connect-src` de [vercel.json](vercel.json). En `.env` solo van valores públicos: está en el repositorio, y las variables `VITE_` pueden acabar en el JavaScript que se descarga.

## Comprobar el código

| Qué comprueba | Comando |
|---|---|
| Tests de módulo y de vista | `npm test` |
| Tests en el navegador | `npm run test:e2e` |
| Linters (fallan con un solo aviso): ESLint para el código y Stylelint para el CSS | `npm run lint` |
| Tipos | `npm run typecheck` |
| Formato (solo chequeo) | `npm run format:check` |
| Formato (corrige los archivos) | `npm run format` |
| Tamaño del JavaScript (limite en .size-limit.js), después de `npm run build` | `npm run size` |
| Rendimiento, accesibilidad, buenas prácticas y SEO, con Lighthouse | `npm run lighthouse` |

- Los tests en el navegador y Lighthouse necesitan Chrome, que se instala una vez con `npx playwright install chromium`. Los dos comandos construyen la app y la sirven en modo producción, así que no hay que arrancarla antes. Ninguno de los dos llama a Apple: usan las mismas respuestas fijas que los demás tests, las de [src/test/apple](src/test/apple/).
- Lighthouse mide cada vista tres veces en escritorio y otras tres en móvil, y se queda con la mediana de cada nota. Falla si en escritorio el rendimiento baja de 95 o alguna de las otras notas baja de 100. El informe completo queda en `lighthouse-report/`. En CI, las notas salen en el resumen del job, y el informe se descarga desde ahí.
- Para pasar un solo archivo: `npm test -- src/ui/App.test.tsx` o `npm run test:e2e -- e2e/app.spec.ts`.
- Al hacer commit, ESLint, Stylelint y Prettier corrigen los archivos que van en él. Si queda un aviso, o si el mensaje no sigue [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/), el commit se rechaza. Los hooks se activan solos con `npm ci`. No hay ninguno para el push porque los tipos y los tests ya los comprueba CI y eso lo haria mucho mas lento sin aportar nada.
- CI ejecuta todo lo de la tabla en cada PR ([ci.yml](.github/workflows/ci.yml)). También comprueba que su título siga el formato de los commits, porque es lo que acaba en `main`.

## Criterios de evaluación

| # | Criterio | Dónde se cumple |
|---|---|---|
| 1 | Un README que explique las tecnologías, la arquitectura, los patrones y los tests, y el porqué de las decisiones | Este README: [Tecnologías](#tecnologías), [Arquitectura](#arquitectura), [Tests](#tests) y el porqué de cada decisión en su sección. |
| 2 | Código claro, con principios SOLID | Cada capa, módulo y componente tiene una sola responsabilidad ([Arquitectura](#arquitectura), [Componentes](#componentes)). [`useCachedRequest`](src/data/cache/useCachedRequest.ts) sirve a los dos recursos sin conocer ninguno, porque recibe cómo leer de la caché y cómo pedir a Apple. Las vistas dependen del resultado que les da un hook, no de `fetch` ni de `localStorage`. Las convenciones están en [docs/conventions.md](docs/conventions.md). |
| 3 | Un linter sin avisos y un formatter | ESLint para el código ([eslint.config.js](eslint.config.js)) y Stylelint para el CSS ([stylelint.config.js](stylelint.config.js)), que fallan con un solo aviso, y Prettier ([prettier.config.js](prettier.config.js)). Pasan en cada commit y en CI: [Comprobar el código](#comprobar-el-código). |
| 4 | Capas con una sola responsabilidad, y por qué esa arquitectura | [Arquitectura](#arquitectura). El linter impide saltarse las capas. |
| 5 | Consola limpia | Cada test falla si algo escribe en la consola, tanto en Vitest ([src/test/setup.ts](src/test/setup.ts)) como en Chrome con la CSP puesta ([e2e/fixtures.ts](e2e/fixtures.ts)). Un error de verdad sí se registra, con su mensaje y su traza, y todo pasa por un solo sitio: [Observabilidad](#observabilidad). |
| 6 | Diseño responsive, con CSS escrito desde cero | Un CSS Module por componente, sin frameworks ni preprocesadores, y variables para colores, espaciados y tipografía ([global.css](src/ui/global.css)), que Stylelint obliga a usar. Los tests de navegador pasan en escritorio y a 320 píxeles de ancho, y [e2e/mainView.spec.ts](e2e/mainView.spec.ts) comprueba las tarjetas por fila de 320 a 2560 píxeles. |
| 7 | Herramientas de GitHub y nomenclatura estándar de commits y ramas | [Cómo se ha construido](#cómo-se-ha-construido): issues, una rama y un PR por issue, Conventional Commits, CI y releases. |
| 8 | Los tests pasan | [Tests](#tests). CI los pasa en cada PR ([ci.yml](.github/workflows/ci.yml)). |
| 9 | Solución modular, basada en componentes, y por qué se dividen así | [Componentes](#componentes). |
| 10 | Webpack o similar | Vite ([vite.config.ts](vite.config.ts)). Por qué Vite y no Webpack: [Tecnologías](#tecnologías). |
| 11 | Custom hooks | Uno por recurso en [src/data](src/data/) (`useTopPodcasts`, `usePodcastDetail` y `useEpisode`), sobre [`useCachedRequest`](src/data/cache/useCachedRequest.ts), y los de los contextos de [src/ui/contexts](src/ui/contexts/). Por qué hooks y no los loaders del router: [Tecnologías](#tecnologías). |
| 12 | TypeScript con tipado completo | `strict` y comprobaciones más exigentes, como `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes` ([tsconfig.base.json](tsconfig.base.json)), y las reglas `strictTypeChecked` de typescript-eslint, que no admiten `any` ni `@ts-ignore`. Lo que llega de Apple se valida con Valibot, que da sus tipos: [Datos de Apple](#datos-de-apple). |
| 13 | Componentes desde cero | Todos están en [src/ui/components](src/ui/components/). Las únicas dependencias de la app son React, React Router, Valibot y DOMPurify ([package.json](package.json)). |
| 14 | Caché para ganar eficiencia, con su estrategia y lo que mejora | [Caché](#caché). |
| 15 | Diseño fiel al propuesto | Las tres vistas siguen el diseño en escritorio. Dónde se aparta y por qué: [Decisiones que se apartan de lo esperado](#decisiones-que-se-apartan-de-lo-esperado). |
| 16 | Modo desarrollo sin minimizar y modo producción concatenado y minimizado | [Ejecutar la app](#ejecutar-la-app). Un test comprueba que producción sirve un solo archivo de JavaScript, minimizado ([e2e/app.spec.ts](e2e/app.spec.ts)). |
| 17 | Todos los requisitos de funcionalidad del enunciado | Sí. Cada uno, con el test que lo prueba: [Requisitos del enunciado](#requisitos-del-enunciado). |
| 18 | Sin librerías de componentes, con componentes propios y estado con Context API | Ninguna librería de componentes ni de estado ([package.json](package.json)). El estado compartido va en tres contextos: [Estado compartido](#estado-compartido). |
| 19 | Mejoras: despliegue, SSR y variables CSS | **Despliegue**: sí, en <https://podcaster-tau.vercel.app>. **SSR**: no, a propósito: los datos viven en la caché del navegador, que el servidor no ve ([Decisiones que se apartan de lo esperado](#decisiones-que-se-apartan-de-lo-esperado)). **Variables CSS**: sí, en [global.css](src/ui/global.css). |
| 20 | Que se pueda probar y cumpla el enunciado, sin que lo añadido cambie lo principal | La app desplegada se prueba sin instalar nada. Lo añadido (móvil, accesibilidad, skeleton, frase de error) no cambia ningún requisito: [Requisitos del enunciado](#requisitos-del-enunciado) y [Decisiones que se apartan de lo esperado](#decisiones-que-se-apartan-de-lo-esperado). |

## Requisitos del enunciado

Cada requisito, con el test que lo prueba. Los nombres de los tests están en inglés, como el código, para buscarlos en su archivo.

| Requisito | Test |
|---|---|
| **General** | |
| La navegación ocurre en cliente, sin recargar el documento | [e2e/mainView.spec.ts](e2e/mainView.spec.ts): «a card opens its podcast without reloading the document» |
| URLs limpias, sin `#`, que se abren directamente | [e2e/app.spec.ts](e2e/app.spec.ts): «opens directly by its URL, without violations of WCAG 2.2 AA», en cada vista |
| Producción sirve los assets concatenados y minimizados | [e2e/app.spec.ts](e2e/app.spec.ts): «production serves a single JavaScript file, minified» |
| Un error se muestra en la consola con su mensaje y su traza | [MainView.test.tsx](src/ui/views/MainView/MainView.test.tsx): «if Apple fails, shows a sentence and logs the message and the trace», y su igual en las otras dos vistas |
| **Vista principal** | |
| Los 100 podcasts más populares según Apple | [MainView.test.tsx](src/ui/views/MainView/MainView.test.tsx): «shows the 100 podcasts» |
| El listado se guarda en el cliente y se vuelve a pedir pasado un día | [MainView.test.tsx](src/ui/views/MainView/MainView.test.tsx): «coming back after 24 hours › asks Apple again and shows the new podcasts» |
| El filtro busca en el título y en el autor | [filterPodcasts.test.ts](src/domain/filterPodcasts.test.ts): «finds a podcast by part of a title» y «finds a podcast by part of an author» |
| El filtro reacciona con cada pulsación | [MainView.test.tsx](src/ui/views/MainView/MainView.test.tsx): «filtering › the list and the counter change with each keystroke» |
| Un podcast lleva a su detalle | [MainView.test.tsx](src/ui/views/MainView/MainView.test.tsx): «a card leads to its podcast» |
| **Detalle de un podcast** | |
| Una barra lateral con la imagen, el título, el autor y la descripción | [PodcastView.test.tsx](src/ui/views/PodcastView/PodcastView.test.tsx): «sidebar › shows the image, the title, the author and the description of the podcast» |
| El número de episodios, y cada uno con su título, su fecha y su duración | [PodcastView.test.tsx](src/ui/views/PodcastView/PodcastView.test.tsx): «episodes › says how many there are in total, and that the table only has the latest» y «each one has its title, its date and its duration» |
| El detalle se guarda en el cliente y se vuelve a pedir pasado un día | [podcastDetail.test.ts](src/data/apple/podcastDetail.test.ts): «cache › saves the detail for 24 hours, counted from the request and not from the response» |
| El título de un episodio lleva a su detalle | [PodcastView.test.tsx](src/ui/views/PodcastView/PodcastView.test.tsx): «episodes › the title of each one leads to it» |
| **Detalle de un episodio** | |
| La misma barra lateral, con la imagen, el título y el autor enlazados al podcast | [EpisodeView.test.tsx](src/ui/views/EpisodeView/EpisodeView.test.tsx): «sidebar › the image, the title and the author lead to the podcast» |
| El título, la descripción y un reproductor nativo de HTML5 | [EpisodeView.test.tsx](src/ui/views/EpisodeView/EpisodeView.test.tsx): «the episode › shows its title, its description with its line breaks, and a native player», y en Chrome, [e2e/episodeView.spec.ts](e2e/episodeView.spec.ts): «the keyboard reaches the player, shows the focus and plays the episode…» |
| El HTML de la descripción se muestra interpretado | [EpisodeView.test.tsx](src/ui/views/EpisodeView/EpisodeView.test.tsx): «the description › in HTML, shows its links, bold, italics, paragraphs and lists» |
| **Cabecera** | |
| El título de la app lleva a la vista principal | [App.test.tsx](src/ui/App.test.tsx): «header › its title links to the main view» |
| Un indicador arriba a la derecha mientras dura cada navegación en cliente | [e2e/navigation.spec.ts](e2e/navigation.spec.ts): «navigation indicator › is shown in each navigation, also when going back and forward» y «is in the top right corner, and nothing moves when it goes away» |

## Tecnologías

| Tecnología | Para qué | Por qué esta |
|---|---|---|
| React 19 y TypeScript 6 | La interfaz y los tipos | TypeScript 6 y no 7, porque typescript-eslint aún no admite la 7 |
| Vite | El servidor de desarrollo y la build | El mismo resultado que con Webpack, con bastante menos configuración que mantener. Basta porque la app es una SPA sin SSR ([Decisiones que se apartan de lo esperado](#decisiones-que-se-apartan-de-lo-esperado)) |
| React Router, en modo declarativo | Las rutas, con URLs limpias | Sin sus loaders: los datos llegan con custom hooks y lo que se carga lo sabe un contexto, que es lo que valora la guía de la prueba. Con los loaders apenas quedaría motivo para ninguno de los dos. A cambio, descartar la respuesta de una vista que el usuario ya ha dejado es cosa nuestra, y está en un solo sitio, `useCachedRequest` |
| [Valibot](https://valibot.dev/) | Validar lo que llega de Apple y lo que se lee de la caché | Por tamaño: con un uso como el de la app, 1,5 KB comprimidos frente a los 95 de Zod con su importación habitual |
| [DOMPurify](https://github.com/cure53/DOMPurify) | Limpiar el HTML de las descripciones | Ver [Seguridad](#seguridad) |
| CSS Modules | Los estilos de cada componente, sin choques de nombres | Lo trae Vite: CSS propio, sin frameworks ni preprocesadores |
| Vitest, Testing Library y MSW | Los tests de módulo y de vista | MSW responde en la frontera HTTP, así que los tests también pasan por la petición |
| Playwright y axe | Los tests en Chrome, y WCAG 2.2 AA | Lo que el navegador simulado no ve: recargas, saltos de layout, contraste |
| ESLint 9, Stylelint, Prettier, Husky, lint-staged y commitlint | El código, el CSS y los mensajes, en cada commit | ESLint 9 y no 10, porque el plugin de accesibilidad aún no admite la 10. Stylelint, con las convenciones de CSS de [docs/conventions.md](docs/conventions.md) |
| size-limit y Lighthouse CI | Los presupuestos de rendimiento, en cada PR | Ver [Rendimiento](#rendimiento) |
| Vercel | El despliegue, con una versión de prueba por PR | Sirve los archivos con las cabeceras de seguridad y la regla de las rutas de [vercel.json](vercel.json) |

## Arquitectura

### Capas

El código se reparte en cuatro capas, y las dependencias van en un solo sentido:

| Capa | Responsabilidad | Puede importar de |
|---|---|---|
| [`src/domain`](src/domain/) | Los tipos y las reglas puras: filtrar, formatear fechas y duraciones, decidir si algo ha caducado | Nadie, tampoco librerías |
| [`src/data`](src/data/) | Pedir los datos a Apple, validarlos, convertirlos a los tipos de `domain` y guardarlos en la caché | `domain` y `observability` |
| [`src/ui`](src/ui/) | Vistas, componentes, hooks y contextos | `domain`, `observability`; y de `data`, solo los hooks de su raíz (`src/data/use*.ts`) |
| [`src/observability`](src/observability/) | Registrar lo que conviene saber de la app en uso: los errores y los planes B | Nadie |

El linter hace cumplir la tabla ([eslint.config.js](eslint.config.js)), y tampoco deja usar `fetch` ni el almacenamiento del navegador fuera de `data`, porque saltarse la capa no siempre pasa por una importación. Así se puede cambiar de dónde salen los datos sin tocar la interfaz, y las reglas se prueban sin montar nada.

Dentro de `data`, cada carpeta cambia por un motivo distinto:

| Carpeta | Qué va en ella |
|---|---|
| La raíz | La interfaz de la capa: los hooks de cada recurso y el tipo `Result` que devuelven. Es lo único que importa `ui` |
| [`apple/`](src/data/apple/) | Lo que sabe de los podcasts: cómo pedírselos a Apple, cómo leer sus respuestas y en qué forma se guardan |
| [`cache/`](src/data/cache/) | El mecanismo para guardar y recuperar datos, sin saber cuáles son, y el hook genérico que mira la caché antes de pedirlos |

Si Apple cambia sus datos, solo cambia `apple/`; si la caché pasara de `localStorage` a otra cosa, solo cambiaría `cache/`.

No se usa una arquitectura hexagonal completa, con puertos y casos de uso, porque con tres vistas de solo lectura los casos de uso se limitarían a pasar la llamada. Qué cambiaría si la app creciera está en [Cómo evolucionaría](#cómo-evolucionaría).

### Recorrido de los datos

```mermaid
flowchart TB
  subgraph ui ["ui"]
    view["Vista<br>MainView, PodcastView o EpisodeView"]
    components["Componentes<br>pintan lo que reciben"]
  end
  subgraph data ["data"]
    hook["Hook del recurso<br>useTopPodcasts, usePodcastDetail o useEpisode"]
    cache[("cache/<br>localStorage, 24 horas")]
    resource["apple/<br>topPodcasts o podcastDetail"]
  end
  subgraph domain ["domain"]
    rules["Tipos y reglas puras<br>Podcast, Episode, filtrar, formatear, caducar"]
  end
  apple(["Apple<br>itunes.apple.com"])

  view -- "1 · pide los datos" --> hook
  hook -- "2 · ¿hay una entrada válida?" --> cache
  hook -- "3 · si no, los pide" --> resource
  resource -- "4 · fetch" --> apple
  resource -- "5 · valida, convierte y guarda" --> cache
  hook -- "6 · loading, error o success con los datos" --> view
  view -- "7 · props" --> components
  ui -.-> domain
  data -.-> domain
```

Las flechas numeradas son el recorrido de los datos al abrir una vista, y las de puntos, las importaciones de `domain`, que comparten las otras dos capas. Si la caché tiene una entrada válida (2), la vista recibe los datos en el primer pintado y los pasos 3 a 5 no ocurren. `observability` no sale en el diagrama porque no forma parte del recorrido: `data` la usa al registrar un error o un aviso.

### Patrones

- **Un custom hook por recurso**, sobre uno genérico, [`useCachedRequest`](src/data/cache/useCachedRequest.ts), que recibe cómo leer de la caché y cómo pedir a Apple. Leer de la caché, pedir, cancelar la petición al salir de la vista y registrar el error están en un solo sitio, y un recurso nuevo no lo cambia.
- **Un solo `status` por resultado.** Un hook de datos devuelve `loading`, `error` o `success`, y los datos solo con `success` ([result.ts](src/data/result.ts)). TypeScript no deja leerlos antes de tiempo, ni tener datos y error a la vez.
- **Validar en la frontera.** Lo que llega de Apple o sale de la caché se valida y se convierte a los tipos de `domain` en cuanto entra. Dentro de la app no hay datos sin comprobar ni nombres de Apple ([Datos de Apple](#datos-de-apple)).
- **Reglas puras en `domain`**, sin React ni librerías, que se prueban solo con datos: el filtro que encuentra «Tiësto» al escribir «tiesto», los formatos de fecha y duración y la caducidad.
- **Las vistas componen y los componentes pintan.** Solo las vistas llaman a los hooks de datos, y los componentes reciben por props lo que muestran ([Componentes](#componentes)).
- **Cada dato que podría desviarse está en un solo sitio**: la dirección de Apple en [.env](.env), que leen las peticiones y la conexión anticipada; las cabeceras y las rutas en [vercel.json](vercel.json), que leen el despliegue y los tests; los colores y los espaciados en [global.css](src/ui/global.css); y adónde va lo que se registra, en [report.ts](src/observability/report.ts).

### Estado compartido

Con Context API, y solo para lo que comparten componentes alejados o lo que tiene que sobrevivir a un cambio de vista:

| Contexto | Qué guarda | Por qué es un contexto |
|---|---|---|
| [FilterContext](src/ui/contexts/FilterContext.tsx) | El texto del filtro | La vista principal se desmonta al salir de ella, y el texto tiene que seguir puesto al volver de un podcast. Al recargar se empieza de cero, porque no se guarda en ningún sitio |
| [NavigationContext](src/ui/contexts/NavigationContext.tsx) | Si hay una navegación en marcha o una vista esperando sus datos | Cada vista avisa de que espera, y la cabecera lo lee para mostrar el indicador. La capa `data` no puede avisar, porque no conoce la interfaz. El aviso y el estado van en dos contextos, para que el listado no se vuelva a pintar cada vez que el indicador aparece o desaparece |
| [ViewFocusContext](src/ui/contexts/ViewFocusContext.tsx) | Si el foco tiene que pasar al encabezado de la vista nueva | Si la vista tiene que cargar, su encabezado no existe hasta que llegan los datos, y el contexto recuerda mientras tanto que el foco está pendiente |

**El indicador de navegación se ve al menos 300 ms.** Con los datos en la caché el cambio de vista es instantáneo, y sin ese mínimo no se percibiría. El contenido no lo espera. Si hay que pedir los datos, dura hasta que llegan o fallan, y con varias navegaciones seguidas solo cuenta la última.

### Observabilidad

Todo lo que conviene saber de la app en uso pasa por [report.ts](src/observability/report.ts), el único archivo al que el linter deja escribir en la consola. Hoy lo escribe ahí; un servicio de errores como Sentry se conectaría en ese archivo, y el resto de la app no cambiaría.

- **`reportError`, para un error que la app supera**: una petición que falla o un dato de Apple que no vale. Se registra con su mensaje y su traza. Si la vista se queda sin sus datos, muestra una frase en lugar del contenido; si solo se descarta un podcast o un episodio, muestra los demás.
- **`reportWarning`, para cuando la app sigue con un plan B.** Hoy solo hay uno: no poder guardar en la caché, porque no cabe o porque el navegador no lo permite. La app funciona igual, solo que pide más veces, así que no es un error. El aviso dice qué entrada era, cuánto ocupaba y el nombre del error, que distingue un caso del otro. Sale una sola vez por carga de página: basta para saber que pasa, y con el almacenamiento bloqueado fallaría cada petición.

Fuera de esos dos casos, la consola queda limpia, y los tests lo exigen ([Tests](#tests)).

## Componentes

Tres criterios deciden dónde se corta:

- **Una vista por ruta**, en [src/ui/views](src/ui/views/). Pide sus datos a un hook, decide qué estado mostrar (cargando, error, no encontrado o los datos) y compone los componentes. Es lo único de la interfaz que conoce la capa `data`.
- **Un componente va aparte si se repite**, en una lista o en dos vistas, **o si tiene lógica propia** que conviene aislar. Si no cumple ninguna de las dos cosas, se queda en su vista: dividir más solo añadiría saltos al leer.
- **Los componentes no piden datos.** Reciben por props lo que muestran, así que se prueban a través de su vista y se pueden mover sin arrastrar nada.

Cada uno tiene su carpeta, con su CSS Module al lado ([docs/conventions.md](docs/conventions.md)):

| Componente | Qué es | Por qué va aparte |
|---|---|---|
| [Header](src/ui/components/Header/Header.tsx) | La cabecera, con el título que lleva a la vista principal | Es común a todas las vistas |
| [NavigationIndicator](src/ui/components/NavigationIndicator/NavigationIndicator.tsx) | El indicador de navegación | Lee el contexto de navegación, se anuncia a los lectores de pantalla y tiene su hueco reservado |
| [ViewHeading](src/ui/components/ViewHeading/ViewHeading.tsx) | El encabezado de cada vista | Lo usan las cuatro vistas, y es el que da el título a la página y recibe el foco |
| [PodcastFilter](src/ui/components/PodcastFilter/PodcastFilter.tsx) | El buscador, con su contador | El contador se anuncia a los lectores de pantalla y reserva su hueco mientras carga el listado |
| [PodcastCard](src/ui/components/PodcastCard/PodcastCard.tsx) | Una tarjeta del listado | Se repite 100 veces |
| [PodcastCardSkeleton](src/ui/components/PodcastCardSkeleton/PodcastCardSkeleton.tsx) | Una tarjeta gris mientras llega el listado | Reutiliza los estilos de la tarjeta real, para que las dos no puedan dejar de medir lo mismo |
| [PodcastLayout](src/ui/components/PodcastLayout/PodcastLayout.tsx) | La rejilla de las vistas de un podcast y de un episodio | La comparten las dos, y así el ancho al que la barra lateral pasa encima del contenido está en un solo sitio |
| [PodcastSidebar](src/ui/components/PodcastSidebar/PodcastSidebar.tsx) | La barra lateral | Es la misma en las dos vistas, como pide el enunciado |
| [PodcastDescription](src/ui/components/PodcastDescription/PodcastDescription.tsx) | La descripción del podcast | En móvil mide si cabe en cuatro líneas y, si no, la recorta con un botón «Show more» |
| [EpisodeTable](src/ui/components/EpisodeTable/EpisodeTable.tsx) | La tabla de episodios | Da formato a las fechas y las duraciones y dice si faltan episodios. La vista solo decide entre la tabla y la frase de que no hay ninguno |
| [EpisodeDescription](src/ui/components/EpisodeDescription/EpisodeDescription.tsx) | La descripción del episodio | Limpia el HTML de terceros con DOMPurify |
| [AudioPlayer](src/ui/components/AudioPlayer/AudioPlayer.tsx) | El reproductor nativo de HTML5 | No descarga el audio hasta que se pulsa play, y no se ve hasta que Chrome ha colocado sus controles |
| [ErrorMessage](src/ui/components/ErrorMessage/ErrorMessage.tsx) | La frase de error | La usan las tres vistas que piden datos |
| [PodcastIdGuard](src/ui/components/PodcastIdGuard/PodcastIdGuard.tsx) | El envoltorio de las rutas de un podcast | Si el identificador de la URL no puede ser de ningún podcast, no monta las vistas y no se pide nada |

La vista «Not found» también se reutiliza: las de un podcast y de un episodio la muestran cuando no existe lo que se busca.

**En móvil, la descripción de un podcast se recorta a cuatro líneas** para que no empuje los episodios muy abajo: hay descripciones de más de 2.000 caracteres. Se mide si cabe, en vez de contar caracteres, porque las líneas que ocupa dependen del ancho, y se mide antes de pintar, para que el botón no aparezca después y empuje los episodios. Los lectores de pantalla la leen entera aunque esté recortada, y el botón les dice si está desplegada.

## Datos de Apple

- **Lo que llega se valida al recibirlo**, porque TypeScript no comprueba lo que llega de fuera. Se convierte ahí mismo en los tipos de `domain`, así que los nombres de Apple no salen de `data`. Los tipos de las respuestas salen de los esquemas de Valibot, y no se escriben dos veces.
- **Un podcast incompleto no estropea el listado, ni un episodio incompleto el detalle.** Se descarta, la consola dice qué campo falla y se muestran los demás. Solo son opcionales la descripción y la duración: un episodio sin audio también se descarta, porque no se puede escuchar. Si la respuesta entera no vale, o no se salva ningún podcast del listado, la vista muestra una frase de error.
- **El detalle de un podcast aparece entero, cuando han llegado el detalle y el listado.** Apple solo da la descripción del podcast en el listado, así que, si no está en la caché, las dos peticiones salen a la vez. Enseñar antes los episodios haría que la descripción los empujara al llegar. De juntar los dos se encarga el hook, y la vista no sabe de dónde sale cada dato. Si el listado falla, o el podcast ya no está en él, se ve sin descripción.
- **El episodio se busca entre los que trae el detalle de su podcast**, así que al llegar desde él no se vuelve a preguntar a Apple. Las dos vistas piden sus datos al mismo hook, y cada una le dice qué tomar del detalle.
- **La tabla dice «Showing the latest 20» cuando no tiene todos los episodios**, para que no parezca que faltan por un fallo: Apple da el total, pero solo los 20 más recientes.
- **Un podcast que no existe no es un error.** Se ve «Not found» y no se escribe nada en la consola. Si el identificador de la URL no es un número, ni siquiera se pregunta a Apple.
- **Al salir de una vista se cancela su petición**, y eso no cuenta como un error.
- **El audio se pide siempre por HTTPS**, aunque Apple dé su dirección con `http://`, porque la CSP no admite otra cosa y relajarla valdría para todos.

## Caché

El enunciado pide que el listado y cada detalle no se vuelvan a pedir a Apple hasta pasado un día. Esta es la estrategia:

- **Qué se guarda**: el listado y cada detalle, en `localStorage`, cada uno en su entrada y con la fecha en que se pidió. Se guardan ya convertidos a los tipos de `domain`, no la respuesta de Apple, y así el listado ocupa la tercera parte: unos 63.000 caracteres en vez de 191.000.
- **Cuándo caduca**: a las 24 horas de la petición. Se comprueba al entrar en la vista, no mientras está abierta, para que el listado no cambie mientras alguien lo lee.
- **Por qué `localStorage`**: se lee de forma síncrona, así que los datos ya están en el primer pintado y la vista no pasa por «cargando». IndexedDB es asíncrona, `sessionStorage` se pierde al cerrar la pestaña y un service worker sería mucho más código para lo mismo.
- **Si algo sale mal**: lo que se lee de la caché también se valida, porque puede estar dañado o ser de una versión anterior de la app. Cada entrada lleva la versión de su formato, y la que no vale se trata como si no existiera. Si no hay espacio, se borran las entradas propias que ya no sirven y se reintenta. Si sigue sin caber, la app funciona igual, solo que pide más veces, y lo avisa en la consola una vez ([Observabilidad](#observabilidad)). Si una entrada ha caducado y Apple falla, se ve el error: unos datos viejos sin avisar parecerían los de hoy.
- **Los archivos de la app** van aparte, en la caché HTTP. El navegador guarda un año los que llevan hash en el nombre, porque su contenido no cambia nunca, y comprueba la página principal en cada visita, para que una versión nueva llegue enseguida.

Qué mejora:

- **Volver a una vista no pide nada a Apple** y la muestra en el primer pintado, sin skeleton ni indicador de espera. Se ahorra la respuesta de Apple al listado, que tarda unos 340 ms con buena conexión.
- **Al pasar de un podcast a uno de sus episodios tampoco se pide nada**, porque el episodio está en el detalle que ya se guardó.
- **Recargar la página o volver otro día antes de 24 horas** da el mismo resultado: [e2e/mainView.spec.ts](e2e/mainView.spec.ts) recarga y comprueba que no sale ninguna petición.
- **Apple recibe menos peticiones**: una por recurso y por navegador al día. Importa porque la app no tiene servidor propio y cada navegador pide a Apple por su cuenta.

## Rendimiento

El rendimiento se trata con presupuestos que CI hace cumplir en cada PR, no con un repaso al final. Un límite solo se relaja con su porqué en el PR.

| Presupuesto | Límite | Medido | Herramienta |
|---|---|---|---|
| JavaScript de producción, con gzip | 130 KB | 100 KB | size-limit |
| Rendimiento en escritorio, en cada vista | 95 o más | 100 en las tres | Lighthouse CI |
| Accesibilidad, buenas prácticas y SEO, en cada vista | 100 | 100 en las tres | Lighthouse CI |
| Saltos de layout al abrir cada vista | 0 | 0 | Playwright |

Las mediciones son del 22 de diciembre de 2026, las de Lighthouse en el CI del [PR #16](https://github.com/jmbaquerosanchez/podcaster/pull/16). Lighthouse se queda con la mediana de tres pasadas y usa las respuestas fijas de los tests, para que un fallo de Apple no bloquee un PR. En móvil saca 95, 98 y 93, y solo informa: sin SSR, la primera carga sale penalizada en ese perfil.

### Qué se ha optimizado

Lo que más pesa al entrar en la vista principal son las imágenes del listado: las 100 que da Apple suman 3,8 MB, aunque en pantalla caben 8. Tres cambios lo reducen:

- **Imágenes en WebP a 340 píxeles**, cambiando el final de la URL que da Apple, que enlaza a un PNG de 170. Pasan de 38 KB a 13 KB de media, con el doble de resolución, medido sobre las 100 del listado. En la barra lateral, la de Song Exploder pasa de 33 KB a 7 KB. Apple no documenta esas URLs, así que la que no tiene la forma esperada se usa tal cual.
- **Solo se descargan las imágenes cercanas a la pantalla.** Las 8 primeras se piden sin esperar a que Chrome calcule qué se ve, y las demás al acercarse a ellas. Son las dos filas que caben en escritorio, y en móvil no suponen ninguna descarga de más, porque Chrome ya pide por adelantado las que están a punto de verse. [e2e/mainView.spec.ts](e2e/mainView.spec.ts) comprueba que al entrar solo se piden las cercanas.
- **La conexión con Apple se abre mientras llega el JavaScript**, con un `preconnect` en [index.html](index.html). No se adelanta la petición en sí, porque se haría también con el listado en la caché.

Además:

- **El audio no se descarga hasta que se pulsa play.** Sin pedirlo, Chrome lo pediría al abrir la vista para leer su duración. A cambio, el reproductor no dice la duración hasta entonces.
- **Nada de lo que ya se ve se mueve mientras carga la página**, y un test lo mide en cada vista, con las respuestas y las imágenes retrasadas a propósito. Cada vista aparece entera cuando tiene todos sus datos, y mientras tanto la principal muestra un skeleton de 100 tarjetas, que da a la página su altura final desde el principio. Las imágenes, el reproductor y el indicador tienen su hueco reservado, las fuentes son las del sistema, que no cambian de tamaño al cargar, y el hueco de la barra de desplazamiento se reserva siempre.
- **El reproductor no se ve hasta que Chrome ha colocado sus controles.** Chrome los pinta antes de conocer su ancho y los recoloca un instante después, y eso es un salto de layout. Un retardo fijo no bastaba con la CPU más lenta, así que la app mide el reproductor y espera una tarea más, que va detrás de la de Chrome.

### Qué se ha dejado fuera a propósito

- **Virtualizar el listado**: con 100 tarjetas no se notaría, y complica el código.
- **Memorizar componentes por sistema**: no hay ningún repintado lento que lo pida. El único de más que se ha visto, el del listado cada vez que aparece el indicador, se evita separando dos contextos, sin memorizar nada.
- **Trocear el JavaScript por rutas**: el enunciado pide los assets concatenados en producción, y con 100 KB en total se ganaría poco.
- **Un service worker**: los datos ya están en `localStorage` y los archivos en la caché HTTP. Añadiría su ciclo de vida y sus actualizaciones, sin una mejora que se note.
- **SSR**: ver [Decisiones que se apartan de lo esperado](#decisiones-que-se-apartan-de-lo-esperado).

## Tests

Un buen test comprueba lo que se observa desde fuera, no cómo está hecho: un refactor que no cambia el comportamiento no rompe ninguno. Cada comportamiento se prueba en la más barata de las tres costuras que pueda observarlo:

| Costura | Herramientas | Qué se prueba ahí | Dónde |
|---|---|---|---|
| Módulo | Vitest y MSW | La lógica sin React: convertir y validar los datos de Apple, la caché con el reloj controlado, el filtro y los formatos | `src/**/*.test.ts`, junto a su módulo |
| Vista | Vitest, Testing Library y MSW | Lo que el usuario ve y hace en una ruta, montada con su router y sus contextos en un navegador simulado. Los componentes y los hooks se prueban a través de ella | `src/**/*.test.tsx`, junto a su vista |
| Navegador | Playwright en Chrome, con axe | Lo que solo se ve en un navegador de verdad y con la build de producción: que navegar no recarga, que cada URL se abre directamente, la consola limpia con la CSP, el audio, el teclado, los saltos de layout y WCAG 2.2 AA | `e2e/*.spec.ts` |

- **Ningún test sale a la red.** Las respuestas fijas de Apple, en [src/test/apple](src/test/apple/), son copias de las reales, y las usan las tres costuras y Lighthouse. Incluyen los casos raros: un episodio sin duración, una descripción con HTML, un podcast fuera del listado y uno con más de 20 episodios.
- **Un test falla si hace una petición sin respuesta fija o si algo escribe en la consola**, aunque nadie lo compruebe a propósito ([src/test/setup.ts](src/test/setup.ts) y [e2e/fixtures.ts](e2e/fixtures.ts)). Se mira al acabar cada test, porque la app captura los errores de sus peticiones y uno lanzado dentro no se notaría. El test que provoca un error o un aviso a propósito lo espera y comprueba qué dice.
- **Los tests de navegador se pasan en dos tamaños**, escritorio y 320 píxeles de ancho, que es lo más estrecho que admite la app.
- **Toda vista tiene su test**: [views.test.ts](src/ui/views/views.test.ts) falla si se añade una sin él.
- **Los nombres dicen lo que se observa**, y los elementos se buscan por su rol y su nombre accesible, como los encontraría quien usa un lector de pantalla.
- **size-limit y Lighthouse no sustituyen a ningún test.** axe va en Playwright y no solo en Lighthouse porque Lighthouse audita la página recién cargada, y no estados como el filtro sin resultados.

### Un ejemplo de cada costura

**Módulo.** El filtro es una función pura de `domain`, y sus casos se prueban sin montar la vista ([filterPodcasts.test.ts](src/domain/filterPodcasts.test.ts)):

```ts
test.for([
  ['part of a title', 'explo', songExploder],
  ['part of an author', 'hirway', songExploder],
  ['another case', 'SONG exploder', songExploder],
  ['no accents, when the author has them', 'tiesto', clublife],
  ['no accents, when the title has them', 'raiz', hastaLaRaiz],
  ['accents that the podcast does not have', 'sóng', songExploder],
  ['spaces at the start and at the end', '  explo ', songExploder],
] as const)('finds a podcast by %s', ([, text, found]) => {
  expect(filterPodcasts(podcasts, text)).toEqual([found]);
});
```

**Vista.** La vista principal, con el reloj adelantado un día: vuelve a pedir el listado a Apple, que ahora responde con otro, y lo muestra ([MainView.test.tsx](src/ui/views/MainView/MainView.test.tsx)):

```tsx
test('asks Apple again and shows the new podcasts', async () => {
  vi.setSystemTime('2026-12-17T12:00:00Z');
  renderApp('/');
  await leaveWhenLoaded();

  vi.setSystemTime('2026-12-18T12:00:00Z');
  const [, second] = topPodcasts.feed.entry;
  server.use(
    http.get(topPodcastsUrl, () =>
      HttpResponse.json({ feed: { entry: [second] } }),
    ),
  );
  await userEvent.click(screen.getByRole('link', { name: 'Podcaster' }));

  expect(await screen.findAllByRole('listitem')).toHaveLength(1);
  expect(screen.getByText('New Rory & MAL')).toBeInTheDocument();
});
```

**Navegador.** En Chrome y con la build de producción, una tarjeta abre su podcast sin recargar el documento ([e2e/mainView.spec.ts](e2e/mainView.spec.ts)):

```ts
test('a card opens its podcast without reloading the document', async ({
  page,
}) => {
  await page.goto('/');
  let reloads = 0;
  page.on('domcontentloaded', () => (reloads += 1));

  await page.getByRole('link', { name: /^Song Exploder/ }).click();

  await expect(page).toHaveURL('/podcast/788236947');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Song Exploder',
  );
  expect(reloads).toBe(0);
});
```

## Accesibilidad

El objetivo es WCAG 2.2 AA.

- **axe recorre cada vista y cada estado** (filtro sin resultados, error y no encontrado), en Chrome, en escritorio y a 320 píxeles. Una sola infracción de nivel A o AA hace fallar CI. Va en los tests de navegador porque el simulado no calcula colores, y no vería los fallos de contraste.
- **Cada vista tiene un encabezado que le da nombre.** Al cambiar de vista recibe el foco y pasa a ser el título de la página, para que quien usa un lector de pantalla sepa dónde está. Si la vista tiene que cargar, ocurre cuando llegan sus datos. Al abrir la app, el foco no se mueve.
- **Cada vista nueva se ve desde arriba, también con atrás y adelante.** Al volver atrás, Chrome recupera la posición en la que se dejó la página, y el encabezado con el foco quedaría fuera de la pantalla. Por eso se desactiva esa función del navegador.
- **Los lectores de pantalla anuncian lo que cambia sin mover el foco**: la carga, solo si hay que pedir los datos a Apple; el número de resultados del filtro, que leen como «11 podcasts» y no como un número suelto; y la frase de error.
- **Todo se usa con teclado y con el foco visible**, y un test de navegador lo recorre en cada vista.
- **Si el usuario ha pedido menos movimiento**, ni el skeleton ni el indicador se animan.

Los colores del diseño que no llegan a AA y la falta de transcripciones están en [Decisiones que se apartan de lo esperado](#decisiones-que-se-apartan-de-lo-esperado).

## Seguridad

La app muestra HTML de terceros, el de las descripciones de los episodios, así que tiene dos barreras:

- **DOMPurify limpia el HTML al mostrarlo.** Conserva los enlaces, las negritas, las cursivas, los párrafos, las listas y las imágenes, y de lo demás solo el texto: un encabezado, un formulario o un estilo de un tercero podrían cambiar la estructura de la vista o fallar WCAG. Los enlaces se abren en otra pestaña, que no tiene acceso a la app. Ese ajuste se hace sobre el HTML ya limpio, y no con un hook de DOMPurify, que se aplicaría a cualquier otra limpieza de la app. Si al limpiarla no queda ninguna etiqueta, es texto plano, como casi todas, y conserva sus saltos de línea.
- **Una política de seguridad de contenido (CSP)** impide que se ejecute lo que se escape. Solo admite scripts y estilos propios, datos de Apple, e imágenes y audio de cualquier sitio con HTTPS, porque cada podcast aloja su audio donde quiere.

Con la CSP van otras cuatro cabeceras. El navegador no adivina el tipo de un archivo (`X-Content-Type-Options`), y ni los enlaces ni las imágenes de terceros saben desde qué página llega el usuario (`Referrer-Policy`). Una ventana que abra la app no tiene acceso a ella (`Cross-Origin-Opener-Policy`), y la cámara, el micrófono y la ubicación quedan denegados, porque la app no los usa (`Permissions-Policy`). HSTS no hace falta, porque ya la envía Vercel.

Las cabeceras, la regla de las rutas y la caché de los archivos se definen una sola vez, en [vercel.json](vercel.json), y el servidor local de producción también las lee de ahí ([vite.config.ts](vite.config.ts)). Así los tests de navegador comprueban lo mismo que se despliega, y el que exige la consola limpia detecta lo que la CSP bloquee de más. En desarrollo no se aplican, porque Vite necesita inyectar código para recargar los cambios.

## Decisiones que se apartan de lo esperado

| Decisión | Por qué |
|---|---|
| **Sin SSR**, aunque la guía lo valora como mejora | Los datos se guardan un día en el navegador y la navegación es en cliente. El servidor no ve esa caché: con SSR habría que mantener otra en él o volver a pedir a Apple lo que el cliente ya tiene. Se comparó con Next y SSR, que da el HTML ya relleno en la primera carga a cambio de esas dos cachés y de un servidor en producción. Sin SSR basta un servidor de archivos estáticos con una regla que devuelve la página principal en cualquier ruta, para que las URLs limpias se abran directamente. A cambio, la primera carga muestra la página vacía hasta que se ejecuta el JavaScript, y en móvil sale penalizada. |
| **Sin el proxy `allorigins.win`** que ofrece el enunciado | Apple admite CORS. El 16 de diciembre de 2026 lo admitían el listado y las 60 peticiones de detalle que se probaron, mientras que el proxy falló en 4 de 5 intentos, tras unos 20 segundos cada uno. Tampoco se usa como reserva: si Apple falla, la app lo dice. |
| **Colores algo más oscuros que en el diseño** | Los del diseño parecen los de Bootstrap 3, y el azul de los enlaces sobre las filas grises (4,33:1) y el gris de los autores (4,48:1) no llegan al contraste mínimo de AA, 4,5:1. Se oscurecen lo justo para pasarlo, igual que el borde del buscador, que como control necesita 3:1. Están en [global.css](src/ui/global.css), cada uno con su porqué. |
| **Los audios no tienen transcripción**, aunque WCAG la pida | Apple no la da. Es la única excepción a AA, y el linter, que exige subtítulos a todo `<audio>`, la deja pasar solo en el reproductor. |
| **La vista de un episodio muestra su título**, no el del podcast | El enunciado dice «el título del podcast», pero su diseño muestra el del episodio, y se sigue el diseño. |
| **Todas las tarjetas del listado miden lo mismo** | En el diseño, las de título largo son algo más altas. Con dos líneas para el título y una para el autor, y puntos suspensivos si no caben, la cuadrícula queda alineada y cada imagen tiene su hueco antes de llegar. |
| **La app se adapta a móvil**, aunque el enunciado solo pide Chrome de escritorio | La guía valora el diseño responsive. En móvil, la barra lateral pasa encima de los episodios y su descripción se recorta a cuatro líneas. |
| **Una frase cuando algo falla**, además del error en la consola | El enunciado no pide gestionar los errores de cara al usuario, pero sin ella la vista se quedaría en blanco. El error se sigue registrando en la consola con su mensaje y su traza. |
| **Un aviso en la consola si no se puede guardar en la caché** | La consola queda limpia salvo por los errores, pero este caso conviene conocerlo si la app tuviera usuarios reales: cuántas veces pasa y por qué. Sale una sola vez por carga de página, para no llenar la consola de quien no puede hacer nada con él ([Observabilidad](#observabilidad)). |

## Cómo evolucionaría

Lo que hay está pensado para tres vistas de solo lectura y una persona. Estos son los cambios que tendrían sentido si la app creciera, con la señal que los justificaría:

| Cambio | Señal | Qué supondría |
|---|---|---|
| **SSR**, con el modo framework de React Router o con Next | Que la primera carga en móvil pese de verdad: visitas reales con un LCP por encima de 2,5 s, o páginas de podcasts que tengan que salir en los buscadores y en la vista previa de un enlace compartido | Cachear en el servidor o en la CDN durante un día, además de en el navegador. Es el coste que hoy no compensa |
| **Una caché compartida delante de Apple** | Más tráfico: hoy cada navegador pide a Apple por su cuenta, y la caché solo ahorra las peticiones del mismo navegador. Si Apple empezara a limitar las peticiones, sería lo primero en notarse | Una función en Vercel que pida a Apple y deje la respuesta un día en la CDN: una petición al día por recurso para todos los usuarios |
| **Una librería de datos**, como TanStack Query | Que haya escrituras, recursos que se invaliden entre sí, o que `useCachedRequest` empiece a acumular opciones: reintentos, refresco en segundo plano, juntar peticiones iguales | Sustituir `cache/` por la librería, con su persistencia en `localStorage`. Las vistas no cambiarían, porque solo ven los hooks de cada recurso |
| **Carpetas por funcionalidad** | Un equipo más grande, con varias personas que tocan a la vez la misma capa por funcionalidades distintas, o cambios que cruzan las tres capas cada vez | Una carpeta por funcionalidad, con sus capas dentro, y lo común aparte. Las reglas de capas del linter seguirían valiendo dentro de cada una, y otra impediría importar lo interno de otra funcionalidad |
| **Registrar los errores fuera de la consola** | Usuarios reales: hoy un error o un aviso solo lo ve quien tiene la consola abierta | Conectar un servicio de errores en [report.ts](src/observability/report.ts), por donde ya pasa todo lo que se registra. El resto de la app no cambiaría |

## Cómo se ha construido

- **Parte de una plantilla propia**, [spa-boilerplate](https://github.com/jmbaquerosanchez/spa-boilerplate), que trae las herramientas, los hooks de Git, CI con sus presupuestos y el despliegue.
- **Una issue por pantalla o funcionalidad**: la pantalla principal, la búsqueda, la del podcast, la del episodio y la limpieza del HTML.
- **Una rama por issue**, con su número y su título: `3-busqueda`.
- **Un PR por rama**, que cierra su issue. CI pasa en él todo lo de [Comprobar el código](#comprobar-el-código) y Lighthouse, y Vercel publica una versión de prueba.
- **Se fusiona con squash.** Cada PR es un solo commit en `main`, con el título en formato [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/) y los mensajes de la rama en el cuerpo. `main` está protegida: solo avanza por PR, y solo si CI pasa.
- **Una release por hito**, con su tag, para recorrer la evolución del proyecto: están en [Releases](https://github.com/jmbaquerosanchez/podcaster/releases).

| Tag | Contenido |
|---|---|
| `v0.1.0` | La plantilla adaptada al proyecto |
| `v0.2.0` | La pantalla principal, con el listado, el filtro y la caché |
| `v0.3.0` | La pantalla del podcast, con sus episodios |
| `v1.0.0` | La entrega: la pantalla del episodio con su reproductor, el HTML de las descripciones limpio, la capa de observabilidad y este README |

El historial completo: [issues](https://github.com/jmbaquerosanchez/podcaster/issues?q=is%3Aissue), [PRs](https://github.com/jmbaquerosanchez/podcaster/pulls?q=is%3Apr) y [commits de `main`](https://github.com/jmbaquerosanchez/podcaster/commits/main).
