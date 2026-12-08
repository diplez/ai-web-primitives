# @diplez/ai-bridge

**Conecta tu agente a los componentes de diplez.** Dos formas, según cómo hable tu agente:

- **[AG-UI](#ag-ui-el-agente-envía-eventos)**: el agente envía eventos y el puente los lleva a los componentes. Sin dependencias.
- **[A2UI](#a2ui-el-agente-arma-la-interfaz)**: el agente arma la interfaz y elige los componentes de diplez de un catálogo.

---

## AG-UI: el agente envía eventos

Si tu agente habla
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

Sin dependencias: el adaptador pesa unos 9 kB.

<p align="center"><img src="https://raw.githubusercontent.com/diplez/ai-web-primitives/main/docs/media/bridge/ag-ui.gif" alt="Un agente AG-UI moviendo el orbe, los pasos, las herramientas, la respuesta y el historial a la vez" width="760"></p>

> Versión temprana (`0.x`): la API puede cambiar antes de la `1.0.0`.

### Instalar y usar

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

### De dónde pueden venir los eventos

`consume()` acepta lo que tengas a mano:

| Origen                                                          | Ejemplo                                |
| --------------------------------------------------------------- | -------------------------------------- |
| La respuesta de `fetch` (Server-Sent Events)                    | `connection.consume(await fetch(url))` |
| Un Observable de eventos (como el del cliente oficial de AG-UI) | `connection.consume(observable)`       |
| Un `ReadableStream`                                             | `connection.consume(response.body)`    |
| Una lista o un iterable asíncrono                               | `connection.consume(events)`           |

También puedes pasar los eventos de a uno con `connection.handle(event)`.

### Opciones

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

## A2UI: el agente arma la interfaz

Con [A2UI](https://a2ui.org) (el protocolo de interfaces generativas de Google) el agente envía
qué componentes mostrar y con qué datos, y tu app los dibuja. Este catálogo suma los componentes
de diplez a los básicos de A2UI (texto, filas, columnas, botones…), así el agente puede usar:

| Componente A2UI | Se dibuja con         | Para qué                                                  |
| --------------- | --------------------- | --------------------------------------------------------- |
| `IntentLens`    | `<dz-intent-lens>`    | Mostrar lo que entendió y dejar que el usuario lo corrija |
| `Approval`      | `<dz-approval>`       | Pedir permiso antes de una acción riesgosa                |
| `ToolCall`      | `<dz-tool-call>`      | Mostrar una herramienta con su entrada y su salida        |
| `Reasoning`     | `<dz-reasoning>`      | Mostrar sus pasos                                         |
| `AgentTimeline` | `<dz-agent-timeline>` | Mostrar todo lo que hizo y permitir reintentar            |
| `Markdown`      | `<dz-markdown>`       | Respuestas con formato                                    |
| `Citation`      | `<dz-citation>`       | Citar una fuente                                          |
| `ThinkingOrb`   | `<dz-thinking-orb>`   | Mostrar qué está haciendo                                 |

### Instalar y usar

```bash
npm install @diplez/ai-bridge @a2ui/web_core@0.17.0 @a2ui/lit@0.17.0   @diplez/ai-web-primitives @diplez/ai-agent-ui @diplez/ai-steer-ui
```

```js
import "@a2ui/lit";
import "@diplez/ai-web-primitives/define";
import "@diplez/ai-agent-ui/define";
import "@diplez/ai-steer-ui/define";
import { MessageProcessor } from "@a2ui/web_core";
import { diplezCatalog } from "@diplez/ai-bridge/a2ui";

const processor = new MessageProcessor([diplezCatalog], (action) => sendToAgent(action));
processor.onSurfaceCreated((surface) => {
  const element = document.createElement("a2ui-surface");
  element.surface = surface;
  document.querySelector("#agent-ui").append(element);
});

// Los mensajes A2UI que envía tu agente:
processor.processMessages(messages);
```

El agente usa el catálogo con `catalogId: DIPLEZ_CATALOG_ID`. Para explicarle qué puede usar,
incluye en su prompt `DIPLEZ_CATALOG_INSTRUCTIONS` y el esquema `diplezCatalog.toJson()`.

### Componentes que responden al agente

`Approval`, `IntentLens` y `AgentTimeline` devuelven lo que eligió el usuario: lo escriben en
una ruta del modelo de datos y después envían la acción del agente.

```json
{
  "id": "confirm_send",
  "component": "Approval",
  "heading": "Send the email to 120 customers",
  "tone": "warning",
  "decision": { "@path": "/decision" },
  "onDecide": { "event": { "name": "decided", "context": { "choice": { "@path": "/decision" } } } }
}
```

| Componente      | Escribe en                                      | Y envía     |
| --------------- | ----------------------------------------------- | ----------- |
| `Approval`      | `decision`: `"approved"` o `"denied"`           | `onDecide`  |
| `IntentLens`    | `confirmed`: `{ intent, changes, instruction }` | `onConfirm` |
| `AgentTimeline` | `forkStep`: el índice del paso para reintentar  | `onFork`    |

> A2UI todavía publica sus paquetes como `0.x`: este catálogo está probado con
> `@a2ui/web_core@0.17.0` y `@a2ui/lit@0.17.0`.

> **Aviso de seguridad (A2UI):** `@a2ui/web_core` 0.17 depende de `zod` 3, que tiene una
> vulnerabilidad conocida ([GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)):
> validar un mensaje con listas desmesuradas puede agotar la memoria de la pestaña. Solo afecta al
> catálogo A2UI; el adaptador AG-UI no usa `zod`. Hasta que A2UI pase a `zod` 4, recibe mensajes A2UI
> solo de tu propio agente y limita su tamaño (por ejemplo, rechaza respuestas de más de 1 MB). El
> catálogo se actualizará cuando A2UI lo haga.

---

## Requisitos

- Navegadores de 2024 en adelante (los mismos que los componentes).
- AG-UI: sin dependencias. A2UI: `@a2ui/web_core` y `@a2ui/lit` 0.17.0, que instala tu app.
- Los componentes de diplez se instalan aparte: usa solo los que necesites.

Sigue [SemVer](https://semver.org/lang/es/). Arquitectura y cómo contribuir:
[`CONTRIBUTING.md`](https://github.com/diplez/ai-web-primitives/blob/main/CONTRIBUTING.md).

## Licencia

[MIT](LICENSE) © diplez
