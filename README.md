# Podcaster

Aplicación web para explorar los 100 podcasts musicales más populares de Apple y escuchar sus episodios. Es una prueba técnica de front-end: una SPA en React y TypeScript, con componentes y CSS propios.

Está en desarrollo. Parte de la plantilla [spa-boilerplate](https://github.com/jmbaquerosanchez/spa-boilerplate), y de momento muestra sus vistas de ejemplo, con datos de [PokeAPI](https://pokeapi.co/).

## Ejecutar la app

Hace falta Node 26. Con nvm, `nvm use` elige la versión que fija [.nvmrc](.nvmrc). Con otra, `npm ci` se niega a instalar ([.npmrc](.npmrc)).

```sh
git clone https://github.com/jmbaquerosanchez/podcaster.git
cd podcaster
npm ci
```

| Modo | Comando | Dirección | Assets |
|---|---|---|---|
| Desarrollo | `npm run dev` | <http://localhost:5173> | Sin minimizar, y se recargan al guardar |
| Producción | `npm run build && npm run preview` | <http://localhost:4173> | Concatenados, con un solo archivo de JavaScript, y minimizados |

El modo producción se sirve con las cabeceras y las reglas de [vercel.json](vercel.json), las mismas del despliegue.

## Comprobar el código

| Qué comprueba | Comando |
|---|---|
| Tests de módulo y de vista | `npm test` |
| Tests en el navegador | `npm run test:e2e` |
| ESLint y Stylelint, que fallan con un solo aviso | `npm run lint` |
| Tipos | `npm run typecheck` |
| Formato (`npm run format` lo corrige) | `npm run format:check` |
| Tamaño del JavaScript, después de `npm run build` | `npm run size` |
| Rendimiento, accesibilidad, buenas prácticas y SEO, con Lighthouse | `npm run lighthouse` |

- Los tests en el navegador y Lighthouse necesitan Chrome, que se instala una vez con `npx playwright install chromium`. Los dos construyen la app y la sirven, así que no hay que arrancarla antes.
- Ningún test sale a la red: todos usan las respuestas fijas de [src/test](src/test/).
- En la salida de los tests salen con ✘ unos pocos que cuentan como pasados: tienen que fallar, porque comprueban que las guardas de red y de consola funcionan.

### Antes de subir cambios

La misma secuencia que ejecuta CI en cada PR, en el mismo orden:

```sh
npm run format:check && npm run lint && npm run typecheck && npm test && npm run build && npm run size && npm run test:e2e
```

Y `npm run lighthouse`, si el cambio toca lo que se carga al abrir una vista.

## Arquitectura

El código se divide en tres capas, con las dependencias en un solo sentido. ESLint hace cumplir la tabla ([eslint.config.js](eslint.config.js)), y tampoco deja usar `fetch` ni el almacenamiento del navegador fuera de `data`.

| Capa | Responsabilidad | Puede importar de |
|---|---|---|
| [`src/domain`](src/domain/) | Los tipos y las reglas puras, como cuándo caducan unos datos | Nadie, tampoco librerías |
| [`src/data`](src/data/) | Pedir los datos a la API, validarlos, convertirlos en los tipos de `domain` y guardarlos en la caché | `domain` |
| [`src/ui`](src/ui/) | Vistas, componentes, hooks y contextos | `domain`; y de `data`, solo los hooks (`use*.ts`) |

Los componentes y los estilos se escriben desde cero, y el estado compartido va en contextos de React: ESLint rechaza las librerías habituales de componentes, de estado y de CSS-in-JS.

Las convenciones que un linter no puede comprobar, y qué se prueba en cada tipo de test, están en [docs/conventions.md](docs/conventions.md).

## Licencia

[MIT](LICENSE).
