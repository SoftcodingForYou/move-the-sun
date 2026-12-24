# Mueve el sol

Un juego en castellano para peques de unos 5 años: Copo, una bolita de nieve, solo puede caminar por la
sombra. Arrastra el sol y las sombras de los árboles y las casas se estiran hasta formar puentes.

**▶️ [Jugar en el navegador](https://softcodingforyou.github.io/move-the-sun/)** (ordenador, tableta o teléfono, sin instalar nada)

> **Estado:** en desarrollo. Las reglas funcionan y el prado ya tiene su aspecto definitivo; los niveles no se
> acaban nunca: a partir del cuarto, el juego los inventa. Faltan más paisajes y sonidos.

## 🎮 Cómo jugar

| | |
| --- | --- |
| **Dedo o ratón** | arrastrar el sol |
| **← →** | mover el sol |
| **Q** | menú |

Copo camina solo cuando una sombra llega hasta el siguiente lugar. Si la sombra se va, vuelve corriendo. No se puede perder.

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

Para probar un nivel sin guardar nada: `http://localhost:5173/?demo=play&nivel=2`.

## 📁 Estructura

La misma que la de Vozimón: `src/game` y `src/world` (reglas), `src/system` (teclas, sonido, aparatos),
`src/components` (pantallas) y `src/__tests__`. En `CLAUDE.md` están los requisitos, lo que falta y las preguntas abiertas.

## 📄 Licencia

[MIT](LICENSE) © 2026 softcoding.for(you)
