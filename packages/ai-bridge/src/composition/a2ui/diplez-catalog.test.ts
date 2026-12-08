// © 2026 diplez. All rights reserved.
// Integración completa: mensajes A2UI → MessageProcessor y renderizador Lit oficiales →
// envoltorios de diplez → componentes reales → acción de vuelta al agente.
import "@a2ui/lit";
import { MessageProcessor } from "@a2ui/web_core";
import { defineAll as defineAgentUi } from "@diplez/ai-agent-ui";
import { defineAll as defineSteerUi } from "@diplez/ai-steer-ui";
import { defineAll as defineWebPrimitives } from "@diplez/ai-web-primitives";
import { DIPLEZ_CATALOG_ID, DIPLEZ_COMPONENTS, diplezCatalog } from "./diplez-catalog.js";

defineWebPrimitives();
defineAgentUi();
defineSteerUi();

const frame = () => new Promise((resolve) => setTimeout(resolve, 0));
async function settle(): Promise<void> {
  for (let i = 0; i < 8; i++) await frame();
}

/** Busca un elemento atravesando Shadow DOM. */
function deepQuery<T extends Element>(root: ParentNode, selector: string): T | null {
  const direct = root.querySelector<T>(selector);
  if (direct) return direct;
  for (const element of root.querySelectorAll("*")) {
    if (element.shadowRoot) {
      const found = deepQuery<T>(element.shadowRoot, selector);
      if (found) return found;
    }
  }
  return null;
}

async function mountSurface(messages: unknown[]) {
  const actions: unknown[] = [];
  const processor = new MessageProcessor([diplezCatalog], (action: unknown) => {
    actions.push(action);
  });
  processor.onSurfaceCreated((surface: unknown) => {
    const element = document.createElement("a2ui-surface") as HTMLElement & { surface: unknown };
    element.surface = surface;
    document.body.append(element);
  });
  processor.processMessages(messages as never);
  await settle();
  return { processor, actions };
}

describe("catálogo A2UI de diplez", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("expone los 8 componentes además de los básicos", () => {
    const names = [...diplezCatalog.components.keys()];
    for (const component of DIPLEZ_COMPONENTS) expect(names).toContain(component.name);
    expect(names).toContain("Column");
    expect(diplezCatalog.id).toBe(DIPLEZ_CATALOG_ID);
  });

  it("genera el documento JSON del catálogo para el agente", () => {
    const document = diplezCatalog.toJson() as { components: Record<string, unknown> };
    expect(Object.keys(document.components)).toEqual(
      expect.arrayContaining(["IntentLens", "Approval", "ToolCall", "AgentTimeline", "Markdown"]),
    );
  });

  it("dibuja los componentes y sigue el modelo de datos", async () => {
    const { processor } = await mountSurface([
      {
        version: "1.0",
        createSurface: {
          surfaceId: "main",
          catalogId: DIPLEZ_CATALOG_ID,
          dataModel: { answer: "Use **cursor** pagination." },
        },
      },
      {
        version: "1.0",
        updateComponents: {
          surfaceId: "main",
          components: [
            { id: "root", component: "Column", children: ["answer", "tool", "orb"] },
            { id: "answer", component: "Markdown", text: { "@path": "/answer" } },
            {
              id: "tool",
              component: "ToolCall",
              name: "search_docs",
              status: "success",
              args: { query: "pagination" },
              result: { total: 2 },
            },
            { id: "orb", component: "ThinkingOrb", phase: "generating", variant: "nebula" },
          ],
        },
      },
    ]);

    const markdown = deepQuery<HTMLElement & { content: string }>(document, "dz-markdown");
    expect(markdown?.content).toBe("Use **cursor** pagination.");
    const tool = deepQuery<HTMLElement & { name: string; status: string; args: unknown }>(
      document,
      "dz-tool-call",
    );
    expect(tool?.name).toBe("search_docs");
    expect(tool?.status).toBe("success");
    expect(tool?.args).toEqual({ query: "pagination" });
    const orb = deepQuery<HTMLElement & { phase: string; variant: string }>(
      document,
      "dz-thinking-orb",
    );
    expect([orb?.phase, orb?.variant]).toEqual(["generating", "nebula"]);

    processor.processMessages([
      {
        version: "1.0",
        updateDataModel: { surfaceId: "main", path: "/answer", value: "Updated." },
      },
    ] as never);
    await settle();
    expect(markdown?.content).toBe("Updated.");
  });

  it("la aprobación escribe la decisión y envía la acción al agente", async () => {
    const { actions } = await mountSurface([
      {
        version: "1.0",
        createSurface: {
          surfaceId: "main",
          catalogId: DIPLEZ_CATALOG_ID,
          dataModel: { decision: "" },
        },
      },
      {
        version: "1.0",
        updateComponents: {
          surfaceId: "main",
          components: [
            {
              id: "root",
              component: "Approval",
              heading: "Send the email to 120 customers",
              tone: "warning",
              decision: { "@path": "/decision" },
              onDecide: {
                event: { name: "decided", context: { choice: { "@path": "/decision" } } },
              },
            },
          ],
        },
      },
    ]);
    const approval = deepQuery<HTMLElement & { approve(): void }>(document, "dz-approval");
    expect(approval).not.toBeNull();
    approval!.approve();
    await settle();
    expect(actions).toHaveLength(1);
    expect(JSON.stringify(actions[0])).toContain('"decided"');
    expect(JSON.stringify(actions[0])).toContain('"approved"');
  });

  it("la lente de intención devuelve las correcciones al agente", async () => {
    const { actions } = await mountSurface([
      {
        version: "1.0",
        createSurface: { surfaceId: "main", catalogId: DIPLEZ_CATALOG_ID, dataModel: {} },
      },
      {
        version: "1.0",
        updateComponents: {
          surfaceId: "main",
          components: [
            {
              id: "root",
              component: "IntentLens",
              intent: {
                goal: "Build a sign-up form",
                assumptions: [{ text: "React", options: ["Vue"], confidence: 0.4 }],
              },
              confirmed: { "@path": "/review" },
              onConfirm: {
                event: { name: "intentConfirmed", context: { review: { "@path": "/review" } } },
              },
            },
          ],
        },
      },
    ]);
    const lens = deepQuery<HTMLElement & { edit(edit: unknown): void; confirm(): unknown }>(
      document,
      "dz-intent-lens",
    );
    expect(lens).not.toBeNull();
    lens!.edit({ type: "replace", id: "assumption-0", text: "Vue" });
    lens!.confirm();
    await settle();
    expect(actions).toHaveLength(1);
    const payload = JSON.stringify(actions[0]);
    expect(payload).toContain("intentConfirmed");
    expect(payload).toContain('Use \\"Vue\\" instead of \\"React\\"');
  });
});
