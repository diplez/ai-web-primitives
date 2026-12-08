# diplez · componentes para interfaces de IA

Paquetes de **Web Components** para construir interfaces de IA: funcionan igual en React, Vue,
Angular, Svelte o HTML plano, y se adaptan a tu marca cambiando una variable de color.

<p align="center"><img src="https://raw.githubusercontent.com/diplez/ai-web-primitives/main/docs/media/orbs.gif" alt="Los 12 diseños de dz-thinking-orb pasando por las fases analyzing, searching, generating y done" width="600"></p>

## Paquetes

| Paquete                                                          | Versión                                                                                                                   | Qué incluye                                                                                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [`@diplez/ai-web-primitives`](packages/ai-web-primitives#readme) | [![npm](https://img.shields.io/npm/v/@diplez/ai-web-primitives)](https://www.npmjs.com/package/@diplez/ai-web-primitives) | Markdown en streaming, pasos de razonamiento, aprobaciones, citas y 12 orbes de pensamiento                                 |
| [`@diplez/ai-agent-ui`](packages/ai-agent-ui#readme)             | [![npm](https://img.shields.io/npm/v/@diplez/ai-agent-ui)](https://www.npmjs.com/package/@diplez/ai-agent-ui)             | Llamadas a herramientas en vivo y una línea de tiempo del agente que se rebobina y se bifurca                               |
| [`@diplez/ai-steer-ui`](packages/ai-steer-ui#readme)             | [![npm](https://img.shields.io/npm/v/@diplez/ai-steer-ui)](https://www.npmjs.com/package/@diplez/ai-steer-ui)             | Lente para corregir lo que entendió el agente antes de actuar y perillas que reescriben la respuesta palabra por palabra    |
| [`@diplez/ai-bridge`](packages/ai-bridge#readme)                 | [![npm](https://img.shields.io/npm/v/@diplez/ai-bridge)](https://www.npmjs.com/package/@diplez/ai-bridge)                 | Conecta agentes a los componentes: adaptador AG-UI (eventos, sin dependencias) y catálogo A2UI (el agente arma la interfaz) |

Cada paquete se instala por separado y tiene su propia documentación de uso:

```bash
npm install @diplez/ai-web-primitives
npm install @diplez/ai-agent-ui
npm install @diplez/ai-steer-ui
npm install @diplez/ai-bridge
```

## Desarrollo

```bash
git clone https://github.com/diplez/ai-web-primitives.git
cd ai-web-primitives
npm install          # instala y enlaza todos los paquetes
npm run validate     # formato, lint, tipos, tests y build de cada paquete
```

La estructura del monorepo, la arquitectura, los estándares de código y cómo agregar componentes
o paquetes nuevos están en [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Licencia

[MIT](LICENSE) © diplez
