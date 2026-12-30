# Convenciones de código

Las que comprueba ESLint están solo en `eslint.config.js`: las capas, las librerías de las que prescinde el proyecto, sin `export default` salvo donde lo lee React Router, sin `index.ts`, `test` en vez de `it` y `console` solo en `src/observability/report.ts`. Aquí están las demás. Algunas también se comprueban solas, y lo dicen: las de CSS, con Stylelint, y que toda vista lleve test.

## Idiomas

- **En inglés**, el código (identificadores, comentarios, tests y mensajes) y los textos visibles de la app.
- **En español**, la documentación, los issues, los PRs y los commits. El prefijo de Conventional Commits va en inglés.

## Carpetas de `src/ui`

| Carpeta | Qué va en ella |
|---|---|
| `views/` | Una vista por ruta, con el sufijo `View`: `NotFoundView` |
| `components/` | Los componentes que usan las vistas |
| `hooks/` | Los hooks de interfaz. Ninguno pide datos: los carga el servidor |
| `contexts/` | El estado que se comparte entre componentes alejados o que se conserva al cambiar de vista |

- **Cada vista y cada componente tiene su carpeta**, con su mismo nombre y con su CSS y su test dentro: `Header/Header.tsx` y `Header/Header.module.css`. También si de momento solo hay un `.tsx`, para no mover archivos al añadir el resto.
- **Cada contexto es un solo archivo**, que exporta su proveedor y sus hooks: `NavigationContext.tsx`, con `NavigationProvider` y `useNavigationStatus`. No tiene carpeta propia porque no lleva CSS y se prueba desde las vistas.
- **Toda vista lleva test**, y `src/ui/views/views.test.ts` falla si a una le falta. Un componente o un hook, solo en el caso que dice el nivel *Vista* de [Tests](#tests).

## Carpetas de `src/data`

| Carpeta | Qué va en ella |
|---|---|
| La raíz | La interfaz de la capa: lo que carga el servidor, en `*.server.ts` |
| `apple/` | Lo que sabe de los podcasts: cómo pedírselos a Apple y cómo leer sus respuestas |

- **`ui` no importa nada de `data`.** Las vistas reciben los datos por props.
- **`routes` solo importa los `*.server.ts` de la raíz**, para sus `loader`. React Router hace fallar la build si uno acaba en el navegador. Por eso también lleva ese sufijo lo que no debe descargarse nunca, como `apple/cleanHtml.server.ts`, que trae una librería entera.
- **Las dependencias van en un solo sentido:** la raíz usa `apple/`, y no al revés. Si Apple cambia sus datos, solo cambia `apple/`.

## Componentes

- Un componente por archivo, escrito como función con nombre: `export function Header()`.
- Las props, en una `interface` con el nombre del componente: `ViewHeadingProps`.

## Datos y errores

- **Los datos solo se pueden leer cuando los hay.** Lo que puede fallar devuelve un `status`, y TypeScript no deja usar los datos sin haberlo mirado antes, como en `requestForPage`:

  ```ts
  type Result<T> = { status: 'success'; data: T } | { status: 'error' };
  ```

- **Lo que carga el servidor devuelve los datos o que han fallado**, con el error ya registrado, y nunca lanza. El `loader` de la ruta decide con eso el estado y la caché de la respuesta, con una de las políticas de `src/routes/cachePolicy.ts`, y la vista recibe los datos por props: sin ellos, muestra la frase de error.
- **El servidor pide los datos a Apple con `requestForPage`**, que pone el límite de espera y registra el error.
- **Lo que conviene saber de la app en uso se registra con `src/observability/report.ts`**, el único sitio que decide adónde va: hoy, a la consola, que Vercel guarda en sus logs; un servicio como Sentry se conectaría solo ahí. `observability` es una capa más, que no importa de ninguna y que pueden usar `data` y `ui`.
- **`reportError`, para un error que la app supera**, con su mensaje y su traza. Los de las peticiones los registra la capa `data`, así que cuando la vista se queda sin datos ya están registrados, y solo le queda mostrar la frase.

## CSS

Stylelint comprueba todas salvo la de `visuallyHidden` (`stylelint.config.js`). Una excepción lleva un comentario `stylelint-disable` con su motivo después de `--`, como el `1px` de `visuallyHidden`.

- Las clases, en camelCase: `.cardTitle`.
- Lo que solo leen los lectores de pantalla lleva `className="visuallyHidden"`, la única clase global. Está en `src/ui/global.css`.
- Los colores, los espaciados y la tipografía salen de las variables de `src/ui/global.css`. Si falta una, se añade ahí.
- Lo que se esconde hasta que el JavaScript lo muestra va dentro de `@media (scripting: enabled)`. Sin JavaScript, nadie lo mostraría.
- Las medidas, en `rem`, para que crezcan con el tamaño de letra del usuario. Los bordes, en píxeles.

## Tests

Cada comportamiento se prueba en el más barato de los cuatro niveles que pueda observarlo:

| Nivel | Qué se prueba ahí | Dónde están sus tests y sus dobles | Comando para un archivo |
|---|---|---|---|
| Módulo | La lógica sin React, por la interfaz pública de cada módulo: los datos de la API convertidos en los nuestros y las reglas de `src/domain`. | `src/**/*.test.ts`, junto a su módulo. Los dobles, en `src/test/`: respuestas fijas de la API servidas en la frontera HTTP, no un doble de nuestros módulos | `npm test -- <file>` |
| Vista | Lo que el usuario ve y hace en una ruta, montada con su router y sus contextos en un navegador simulado. Los componentes y los hooks se prueban a través de ella. Uno tiene su propio test solo si tiene lógica propia con casos que desde la pantalla cuesta provocar; si solo pinta lo que recibe, lo cubre su vista. | `src/**/*.test.tsx`, junto a la vista, el componente o el hook, con los mismos dobles de `src/test/` | `npm test -- <file>` |
| Servidor | Lo que responde cada dirección: el HTML, el estado y las cabeceras, también cuando Apple falla. Se le pide a la build, sin navegador ni puerto. | `src/routes/*.test.ts`, junto a la ruta. `npm test` construye antes la app en una carpeta aparte, y Apple son los mismos dobles de `src/test/` | `npm test -- <file>` |
| Navegador | Solo lo que los demás no pueden observar, en Chrome y con la build de producción: que navegar no recarga el documento, que cada URL se abre directamente, que la consola queda limpia, que se puede usar con teclado, que nada se mueve al cargar y que axe no encuentra infracciones de WCAG 2.2 AA. axe va aquí y no en Vista porque el navegador simulado no calcula colores y no vería los fallos de contraste; pasa por cada vista y cada estado (error, no encontrado), en tamaño de escritorio y de móvil. | `e2e/*.spec.ts`. Las peticiones del navegador y las del servidor se interceptan con las mismas respuestas fijas de `src/test/`, y `network.use()` las cambia para un solo test | `npm run test:e2e -- <file>` |

- El nombre dice lo que se observa, no cómo está hecho: «links to the main view».
- Una vista se monta con `renderApp(ruta)`, que incluye el router y los contextos. Los `loader` se ejecutan ahí mismo, así que el contenido hay que esperarlo; en la app llega dentro de la página.
- Los elementos se buscan por su rol y su nombre accesible.

## Comentarios

- Explican un porqué que el código no puede contar.
