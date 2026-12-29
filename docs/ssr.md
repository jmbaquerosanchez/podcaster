# La versión con SSR

La rama `ssr` es una alternativa a la app de `main`: la misma aplicación, optimizada con renderizado en el servidor. No tiene que cumplir los requisitos de la prueba técnica, que ya cumple `main`.

Mientras dure la migración, el [README](../README.md) describe la app de `main`. Lo que ya es distinto está aquí.

## Objetivo

En `main`, el HTML llega vacío. La primera portada espera a que se descargue el JavaScript, a que Apple responda y a que React pinte el listado. Con SSR, el HTML llega con el listado ya pintado y sale de la CDN de Vercel, así que esas esperas desaparecen, salvo para quien entra cuando la CDN aún no tiene la página.

La meta es un LCP en móvil por debajo de 2 segundos.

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
| 1 | React Router en modo framework, alrededor de la app actual | En Vercel, la segunda petición sale de la CDN y la app funciona sin bloqueos de la CSP | |
| 2 | Las rutas pasan al servidor: el listado, después podcast y episodio, y al final se borra lo que sobra | Las vistas se leen enteras sin JavaScript | |
| 3 | La caché de la CDN y la de los datos de Apple en el servidor | Con Apple caído se ven las páginas ya guardadas | |
| 4 | Precarga, filtro en la URL y vuelta atrás a la misma posición | De un podcast a un episodio no se piden datos | |
| 5 | Portadas del tamaño justo, buscadores y vista previa al compartir | El LCP en móvil baja de 2 segundos | |
| 6 | La comparación con `main`, en el README | | |
