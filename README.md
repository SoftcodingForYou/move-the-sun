<p align="center">
  <a href="https://softcodingforyou.github.io/move-the-sun/"><img src="docs/screenshots/titulo.jpg" alt="Pantalla de inicio de Mueve el sol: las letras del título proyectan su sombra sobre el prado" width="760"></a>
</p>

<p align="center">
  <b>Arrastra el sol, estira las sombras y lleva a Copo a casa.</b><br>
  Un juego en castellano para peques desde los 5 años.
</p>

<p align="center">
  <a href="https://softcodingforyou.github.io/move-the-sun/"><b>▶ Jugar ahora</b></a><br>
  Gratis, en el navegador: ordenador, tableta o teléfono. Sin instalar nada.
</p>

<p align="center">
  <img alt="React 18" src="https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white&labelColor=0b1f2b">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3f8ef0?logo=typescript&logoColor=white&labelColor=0b1f2b">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5-ff7a3d?logo=vite&logoColor=white&labelColor=0b1f2b">
  <img alt="Idioma: español" src="https://img.shields.io/badge/idioma-espa%C3%B1ol-ffd77c?labelColor=0b1f2b">
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-8ed060?labelColor=0b1f2b"></a>
</p>

Copo es una bolita de nieve con bufanda roja. El sol lo derrite, así que **solo puede caminar por la sombra**. Mueve
el sol y las sombras de los árboles, las casas y las torres se estiran hasta formar puentes. ¿Encuentras el camino al iglú?

## ✨ Qué tiene

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/puente.jpg" alt="Copo cruza por la sombra de un árbol"></td>
    <td width="50%"><img src="docs/screenshots/tarde.jpg" alt="El sol se pone y las sombras son muy largas"></td>
  </tr>
  <tr>
    <td><b>Puentes de sombra</b>: mueve el sol a un lado y la sombra cae hacia el otro. En la sombra se abren flores de luz que marcan el camino.</td>
    <td><b>De la mañana a la tarde</b>: el sol marca la hora, de 06:00 a 18:00. A mediodía las sombras son cortas; al atardecer, larguísimas.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/nivel.jpg" alt="Un nivel con casas, una torre, un árbol y una seta"></td>
    <td><img src="docs/screenshots/casa.jpg" alt="Copo llega al iglú y el prado se llena de color"></td>
  </tr>
  <tr>
    <td><b>Niveles sin fin</b>: los tres primeros enseñan a jugar; a partir del cuarto, el juego los inventa y comprueba que se pueden resolver.</td>
    <td><b>El sol pinta el mundo</b>: todo duerme en la niebla hasta que le da la luz. Cuando Copo llega a casa, el color lo llena todo.</td>
  </tr>
</table>

## 🎮 Cómo jugar

| | |
| --- | --- |
| **Dedo o ratón** | arrastrar el sol |
| **← →** | mover el sol |
| **Espacio** | jugar (en la pantalla de inicio) |
| **Q** | menú |

Copo camina solo cuando una sombra llega hasta el siguiente lugar. Si la sombra se va, vuelve corriendo. **No se puede
perder** y no hay prisa. Los helados son un reto extra: no hacen falta para llegar a casa.

## 👨‍👩‍👧 Para adultos

- **Qué se practica:** cómo se mueven las sombras con el sol, planear un camino paso a paso y ver la hora en formato de 24 horas.
- **Para comentar juntos:** ¿dónde está el sol cuando la sombra cae a la derecha? ¿Cuándo es más corta?
- **Privacidad:** el juego no recoge ni envía ningún dato. No tiene anuncios, cuentas ni contador de visitas, y la propia
  página impide al navegador abrir conexiones. Solo se guardan en tu dispositivo los ajustes y el nivel.

## 🛠️ Para desarrollar

Hace falta Node.js con npm.

```bash
npm install
npm run dev         # servidor de desarrollo: abre la dirección que muestra
npm run dev:movil   # lo mismo con https en la red de casa, para probar en un teléfono
npm run build       # versión para publicar, en dist/
npm run preview     # ver esa versión
npm test            # pruebas de las reglas y de la privacidad
npm run typecheck   # comprobación de TypeScript
```

Con `npm run dev:movil`, abre en el teléfono la dirección «Network» y acepta el aviso del certificado: lo crea tu
propio ordenador, y sin https los navegadores no dan permiso para la cámara ni el micrófono.

Para probar un nivel sin guardar nada: `http://localhost:5173/?demo=play&nivel=2`. Cada nivel sale de su número: el 16 es siempre el mismo.

## 📁 Estructura

La misma que la de Vozimón: `src/game` y `src/world` (reglas), `src/system` (teclas, sonido, aparatos),
`src/components` (pantallas) y `src/__tests__`. En `CLAUDE.md` están los requisitos, lo que falta y las preguntas abiertas.

> **Estado:** en desarrollo. Faltan más paisajes, las adivinanzas de sombras y más sonidos.

## 📄 Licencia

[MIT](LICENSE) © 2026 softcoding.for(you)
