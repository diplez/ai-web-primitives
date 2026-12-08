# @diplez/ai-bridge

**Conecta tu agente a los componentes de diplez en una línea.** Si tu agente habla
[AG-UI](https://docs.ag-ui.com), el protocolo abierto de eventos entre agentes e interfaces (creado
por CopilotKit y compatible con frameworks como LangGraph o Mastra), el puente lleva cada evento al
componente que corresponde:

| Lo que hace el agente                | Dónde se ve                                     |
| ------------------------------------ | ----------------------------------------------- |
| Escribe la respuesta                 | `<dz-markdown>`, en streaming                   |
| Piensa o avanza por pasos            | `<dz-reasoning>`                                |
| Usa una herramienta                  | Un `<dz-tool-call>` nuevo por cada llamada      |
| Todo lo anterior, en orden           | `<dz-agent-timeline>`                           |
| Está analizando, buscando, generando | `<dz-thinking-orb>` o `<dz-thinking-indicator>` |

Sin dependencias: pesa unos 9 kB.

<p align="center"><img src="https://raw.githubusercontent.com/diplez/ai-web-primitives/main/docs/media/bridge/ag-ui.gif" alt="Un agente AG-UI moviendo el orbe, los pasos, las herramientas, la respuesta y el historial a la vez" width="760"></p>

> Versión temprana (`0.x`): la API puede cambiar antes de la `1.0.0`.

---

## Instalar y usar

**1. Instalar** el puente y los componentes que quieras mostrar:

```bash
npm install @diplez/ai-bridge @diplez/ai-web-primitives @diplez/ai-agent-ui
```

**2. Poner los componentes en la página** (todos son opcionales: usa solo los que quieras):

```html
<dz-thinking-orb id="orb"></dz-thinking-orb>
<dz-reasoning id="steps"></dz-reasoning>
<div id="tools"></div>
<dz-markdown id="answer"></dz-markdown>
<dz-agent-timeline id="history"></dz-agent-timeline>
```

**3. Conectar y consumir los eventos del agente:**

```js
import "@diplez/ai-web-primitives/define";
import "@diplez/ai-agent-ui/define";
import { connectAgUi } from "@diplez/ai-bridge";

const connection = connectAgUi({
  orb: document.querySelector("#orb"),
  reasoning: document.querySelector("#steps"),
  toolCalls: document.querySelector("#tools"), // aquí aparece un <dz-tool-call> por herramienta
  markdown: document.querySelector("#answer"),
  timeline: document.querySelector("#history"),
});

// Tu endpoint AG-UI responde con Server-Sent Events:
await connection.consume(await fetch("/api/agent", { method: "POST", body }));
```

Eso es todo: la respuesta se escribe sola, cada herramienta aparece con sus argumentos y su
resultado, y el historial queda listo para revisar.

---

## De dónde pueden venir los eventos

`consume()` acepta lo que tengas a mano:

| Origen                                                          | Ejemplo                                |
| --------------------------------------------------------------- | -------------------------------------- |
| La respuesta de `fetch` (Server-Sent Events)                    | `connection.consume(await fetch(url))` |
| Un Observable de eventos (como el del cliente oficial de AG-UI) | `connection.consume(observable)`       |
| Un `ReadableStream`                                             | `connection.consume(response.body)`    |
| Una lista o un iterable asíncrono                               | `connection.consume(events)`           |

También puedes pasar los eventos de a uno con `connection.handle(event)`.

---

## Opciones

| Opción          | Para qué                                                               |
| --------------- | ---------------------------------------------------------------------- |
| `markdown`      | Dónde va la respuesta                                                  |
| `reasoning`     | Dónde van los pasos (`STEP_*`) y el razonamiento (`REASONING_*`)       |
| `toolCalls`     | Contenedor donde se agrega un `<dz-tool-call>` por herramienta         |
| `toolCallsOpen` | Mostrar las herramientas abiertas                                      |
| `timeline`      | Dónde va el historial                                                  |
| `orb`           | Qué muestra la fase (`analyzing`, `searching`, `generating`, `done`)   |
| `locale`        | Idioma de los textos que agrega el puente: `en` (por defecto) o `es`   |
| `labels`        | Cambiar esos textos uno por uno                                        |
| `onUnhandled`   | Recibe los eventos que el puente no usa (estado, actividad, `CUSTOM`…) |

Si la ejecución falla (`RUN_ERROR`), los pasos en curso quedan en rojo, las herramientas abiertas
muestran el error y el historial registra el fallo.

<details>
<summary>Usarlo con otros componentes (React, propios…)</summary>

Cada opción acepta cualquier objeto con los mismos métodos que el componente de diplez, por
ejemplo un adaptador hacia tu propio estado de React:

```js
connectAgUi({
  markdown: {
    streaming: false,
    appendText: (delta) => setAnswer((text) => text + delta),
  },
  toolCalls: { create: (name) => createMyToolCard(name) }, // devuelve { appendArgs, run, complete, fail }
});
```

Los tipos (`MarkdownTarget`, `ReasoningTarget`, `TimelineTarget`, `PhaseTarget`,
`ToolCallFactory`) describen lo mínimo que necesita cada uno.

</details>

<details>
<summary>Eventos que entiende</summary>

`RUN_STARTED`, `RUN_FINISHED`, `RUN_ERROR`, `STEP_STARTED`, `STEP_FINISHED`,
`TEXT_MESSAGE_START`/`CONTENT`/`END`/`CHUNK` (solo los del asistente),
`TOOL_CALL_START`/`ARGS`/`END`/`RESULT`/`CHUNK`,
`REASONING_START`/`MESSAGE_START`/`MESSAGE_CONTENT`/`MESSAGE_END`/`MESSAGE_CHUNK`/`END` y
`SUBAGENT_STARTED`/`FINISHED`/`ERROR`. Los demás van a `onUnhandled`.

Para usar la traducción sin el DOM (por ejemplo en tests), `AgUiTranslator` convierte cada evento
en una lista de acciones.

</details>

---

## Requisitos

- Navegadores de 2024 en adelante (los mismos que los componentes).
- Sin dependencias. Los componentes se instalan aparte: usa solo los que necesites.

Sigue [SemVer](https://semver.org/lang/es/). Arquitectura y cómo contribuir:
[`CONTRIBUTING.md`](https://github.com/diplez/ai-web-primitives/blob/main/CONTRIBUTING.md).

## Licencia

[MIT](LICENSE) © diplez
