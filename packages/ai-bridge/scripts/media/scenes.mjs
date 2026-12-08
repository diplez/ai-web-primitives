// © 2026 diplez. All rights reserved.
// Escenas que graba `npm run media` para los GIFs del README (código de navegador).
// Un agente simulado emite eventos AG-UI reales y el puente los lleva a los componentes.
import { defineAll as defineAgentUi } from "../../../ai-agent-ui/dist/index.js";
import { defineAll as defineWebPrimitives } from "../../../ai-web-primitives/dist/index.js";
import { connectAgUi } from "../../dist/index.js";

defineWebPrimitives();
defineAgentUi();

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const stage = document.querySelector("#stage");

/** Texto en trozos, como llega de un modelo. */
const pieces = (text, size) =>
  Array.from({ length: Math.ceil(text.length / size) }, (_unused, index) =>
    text.slice(index * size, (index + 1) * size),
  );

async function* agentRun() {
  const t0 = Date.now();
  const at = (seconds) => t0 + seconds * 1000;
  yield { type: "RUN_STARTED", threadId: "demo", runId: "r1", timestamp: at(0) };
  yield { type: "STEP_STARTED", stepName: "Plan the answer", timestamp: at(1) };
  yield { type: "REASONING_MESSAGE_START", messageId: "rs1", role: "reasoning", timestamp: at(1) };
  for (const delta of pieces(
    "The user wants cursor pagination. I'll check the API docs first.",
    6,
  )) {
    await wait(55);
    yield { type: "REASONING_MESSAGE_CONTENT", messageId: "rs1", delta };
  }
  yield { type: "REASONING_MESSAGE_END", messageId: "rs1" };
  yield { type: "STEP_FINISHED", stepName: "Plan the answer" };
  await wait(500);
  yield {
    type: "TOOL_CALL_START",
    toolCallId: "t1",
    toolCallName: "search_docs",
    timestamp: at(4),
  };
  for (const delta of pieces('{"query": "cursor pagination", "limit": 3}', 4)) {
    await wait(50);
    yield { type: "TOOL_CALL_ARGS", toolCallId: "t1", delta };
  }
  yield { type: "TOOL_CALL_END", toolCallId: "t1" };
  await wait(1300);
  yield {
    type: "TOOL_CALL_RESULT",
    messageId: "tr1",
    toolCallId: "t1",
    content: '{"total": 2, "top": "API guide"}',
  };
  await wait(500);
  yield { type: "TEXT_MESSAGE_START", messageId: "m1", role: "assistant", timestamp: at(9) };
  const answer =
    "Use **cursor pagination**: each response includes a `next_cursor`. Send it back as `?cursor=` until it is `null`.";
  for (const delta of pieces(answer, 5)) {
    await wait(45);
    yield { type: "TEXT_MESSAGE_CONTENT", messageId: "m1", delta };
  }
  yield { type: "TEXT_MESSAGE_END", messageId: "m1" };
  yield { type: "RUN_FINISHED", threadId: "demo", runId: "r1", timestamp: at(12) };
}

const scenes = {
  "ag-ui": {
    width: 860,
    setup() {
      stage.innerHTML = `
        <div class="main">
          <div class="head"><dz-thinking-orb id="orb" variant="sphere"></dz-thinking-orb><b>AG-UI agent</b> → diplez components</div>
          <dz-reasoning id="steps" open></dz-reasoning>
          <div class="tools" id="tools"></div>
          <dz-markdown id="answer"></dz-markdown>
        </div>
        <dz-agent-timeline id="history" style="--dz-timeline-max-height: 380px"></dz-agent-timeline>`;
      stage.style.minHeight = "520px";
    },
    async run() {
      const $ = (selector) => stage.querySelector(selector);
      const connection = connectAgUi({
        orb: $("#orb"),
        reasoning: $("#steps"),
        toolCalls: $("#tools"),
        toolCallsOpen: true,
        markdown: $("#answer"),
        timeline: $("#history"),
      });
      await wait(700);
      await connection.consume(agentRun());
      await wait(2600);
    },
  },
};

const scene = scenes[location.hash.slice(1)];
stage.style.width = `${scene.width}px`;
scene.setup();
window.runScene = () => scene.run();
