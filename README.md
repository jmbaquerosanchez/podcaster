# Podcaster con SSR

Esta es la rama `ssr`: la misma aplicación que hay en `main`, pero con las páginas pintadas en el servidor. Lista los 100 podcasts musicales más populares de Apple y permite escuchar sus episodios.

- **`main`** es la prueba técnica: una SPA que cumple el enunciado. Desplegada en <https://podcaster-tau.vercel.app>.
- **`ssr`** es una alternativa que no tiene que cumplirlo. Existe para comprobar cuánto se gana con el servidor y qué cuesta. Desplegada en <https://podcaster-ssr.vercel.app>.

Este README compara las dos. Cómo está hecha esta, fase a fase y con el porqué de cada decisión, está en [docs/ssr.md](docs/ssr.md).

## La comparación

El LCP es el tiempo hasta que se ve lo más grande de la pantalla, como una portada o un párrafo.

| Vista | LCP `main` | LCP `ssr` | Mejora | Nota `main` | Nota `ssr` | Descarga `main` | Descarga `ssr` |
|---|---|---|---|---|---|---|---|
| Listado | 2811 ms | 1891 ms | 33 % | 95 | 100 | 386 kB | 380 kB |
| Podcast | 2705 ms | 1761 ms | 35 % | 96 | 100 | 164 kB | 143 kB |
| Episodio | 3040 ms | 914 ms | 70 % | 94 | 100 | 164 kB | 142 kB |

Medido el 31 de diciembre de 2026 con Lighthouse, como un móvil, en las dos webs publicadas y una detrás de otra. Cada valor es la mediana de tres pasadas. De una medición a otra, el LCP puede cambiar entre 100 y 200 ms. Se repite con:

```sh
npm run measure -- https://podcaster-ssr.vercel.app
```

**Al volver a una página, la diferencia es menor.** Lighthouse mide siempre una primera visita, y `main` está pensada para la segunda, porque guarda los datos 24 horas en el navegador. Medida aparte, simulando un móvil con una conexión lenta, la segunda visita al listado tarda 1,3 s en `main` y 0,9 s en `ssr`. En un podcast, 0,9 y 0,8 s: casi lo mismo. Es la mediana de tres visitas, y no se compara con la tabla, porque se mide de otra forma.

### Por qué es más rápida

En `main`, la primera visita espera tres cosas seguidas: que se descargue el JavaScript, que Apple responda y que React pinte la vista. En `ssr`, el HTML llega con el contenido puesto y la CDN de Vercel lo guarda, así que nadie espera a Apple salvo quien abre una página que la CDN no tiene.

El episodio es el que más gana porque lo más grande que muestra es texto, que ya viene en el HTML. Una portada hay que descargarla aparte.

## Qué se gana

- **Las tres vistas se leen sin JavaScript.** Mientras se descarga, ya se ve todo.
- **Un enlace compartido enseña el podcast o el episodio**, con su nombre, su descripción y su portada. En `main`, todos salen como «Podcaster».
- **Con Apple caído se siguen viendo las páginas que la CDN ya tiene**, hasta una semana.
- **Con muchos usuarios, Apple recibe menos peticiones.** La CDN guarda cada página una hora para todos los de su zona. En `main`, cada navegador pide por su cuenta.
- **Lo que no existe responde 404**, y no una página con estado 200.

Hay otras dos mejoras que no necesitan un servidor, y se podrían llevar a `main`: el filtro va en la URL (`/?q=rock`), y el botón Atrás devuelve a la misma posición del listado.

## Qué se pierde

- **Más JavaScript:** 119 kB frente a 103. React Router añade el código que conecta la página con el servidor.
- **Hace falta un servidor.** `main` son archivos que se pueden alojar en cualquier sitio. Esta necesita Node, y las cachés dependen de cómo funciona la CDN de Vercel.
- **Quien abre una página que la CDN no tiene, espera a Apple con la pantalla en blanco.** La página empieza a llegar en unos 0,5 s, cuando lo normal son 0,1. En `main`, la cabecera sale sin esperar a Apple.
- **Hay errores que solo salen al publicar.** Una de las versiones funcionaba en local y en Vercel daba error 500 en todas las páginas, porque allí una librería se carga de otra forma. Los tests del servidor se ejecutan desde entonces con esa misma restricción.
- **El servidor no conoce al usuario.** Las fechas son siempre las de Madrid, y en móvil queda un hueco debajo de las descripciones cortas, porque no puede saber cuántas líneas ocuparán.

## Cuál elegiría

En otra app, dependería de quién la visita y de qué ve:

- **SSR**, si todos ven las mismas páginas y la gente llega desde un buscador o un enlace compartido, casi siempre por primera vez y con el móvil. Es el caso normal de un catálogo público como este.
- **La SPA**, si cada persona ve sus propios datos, como en un correo o en la web de un banco. Una copia en la CDN no sirve para todos, así que el servidor tendría que pintar la página en cada visita. Y al ser datos privados, no hay nada que enseñar en un buscador ni en una vista previa.
- **También la SPA**, si casi todas las visitas son de gente que vuelve o si solo se pueden alojar archivos. La diferencia al volver es pequeña, y no compensa mantener un servidor.

Para esta prueba, la SPA es la correcta: el enunciado pide guardar los datos un día en el navegador, y con SSR esa caché pierde el sentido.

## Lo que se probó y no se quedó

| Qué | Por qué no |
|---|---|
| Pedir la primera portada con prioridad | El LCP no bajó: 1974 ms con ella y 1928 sin ella, en local |
| Precargar un podcast al apuntar a su tarjeta | Vercel hace que el navegador lo vuelva a pedir al pulsar: más peticiones a cambio de muy poco |
| Guardar los datos de Apple también en el servidor | Solo ayudaría en las páginas que la CDN no tiene, que ya responden en menos de un segundo |

## Ejecutarla

Hace falta Node 26, la versión que fija [.nvmrc](.nvmrc).

```sh
git clone --branch ssr https://github.com/jmbaquerosanchez/podcaster.git
cd podcaster
npm ci
```

| Para qué | Comando |
|---|---|
| Desarrollo, en <http://localhost:5173> | `npm run dev` |
| Producción, en <http://localhost:4173> | `npm run build && npm run preview` |
| Tests de módulo, de vista y de servidor | `npm test` |
| Tests en el navegador | `npm run test:e2e` |
| Linters y tipos | `npm run lint && npm run typecheck` |
| Tamaño del JavaScript, después de la build | `npm run size` |
| Lighthouse, en escritorio y en móvil | `npm run lighthouse` |

Los tests en el navegador y Lighthouse necesitan Chrome, que se instala una vez con `npx playwright install chromium`. Ninguno llama a Apple: usan respuestas fijas.

CI ejecuta todo en cada PR. Falla si el JavaScript pasa de 120 kB, si el rendimiento baja de 95 en cualquier vista, en escritorio o en móvil, o si la accesibilidad, las buenas prácticas o el SEO bajan de 100. En `main`, las notas de móvil solo informan.

## Para saber más

- [docs/ssr.md](docs/ssr.md): cómo está hecha esta versión, qué cambió en cada fase y las decisiones.
- [docs/conventions.md](docs/conventions.md): las convenciones de código.
- [El README de `main`](https://github.com/jmbaquerosanchez/podcaster/blob/main/README.md): lo que las dos comparten, como las capas, la accesibilidad y la estrategia de tests. Lo que cuenta de la caché y de los hooks de datos solo vale para `main`.
