// © 2026 diplez. All rights reserved.

/** Lo que el puente acepta como origen de eventos. */
export type AgUiEventSource =
  | AsyncIterable<unknown>
  | Iterable<unknown>
  | ReadableStream<Uint8Array>
  | { readonly body: ReadableStream<Uint8Array> | null }
  | ObservableLike;

/** Un Observable (por ejemplo, el de `HttpAgent.run()` del cliente oficial de AG-UI). */
export interface ObservableLike {
  subscribe(observer: {
    next: (value: unknown) => void;
    error: (error: unknown) => void;
    complete: () => void;
  }): unknown;
}

export function isObservableLike(value: unknown): value is ObservableLike {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { subscribe?: unknown }).subscribe === "function" &&
    !(Symbol.asyncIterator in value)
  );
}

/**
 * Lee eventos AG-UI de un origen. Una `Response` de `fetch` o un `ReadableStream` se leen como
 * Server-Sent Events (líneas `data: {json}`); una lista o un iterable asíncrono se recorren tal
 * cual (los textos se interpretan como JSON). Lo que no es JSON válido se descarta.
 */
export async function* readEvents(
  source: Exclude<AgUiEventSource, ObservableLike>,
): AsyncGenerator<unknown> {
  const stream = toByteStream(source);
  if (stream) {
    yield* readServerSentEvents(stream);
    return;
  }
  for await (const item of source as AsyncIterable<unknown> | Iterable<unknown>) {
    const event = typeof item === "string" ? parseJson(item) : item;
    if (event !== undefined) yield event;
  }
}

function toByteStream(source: unknown): ReadableStream<Uint8Array> | null {
  if (typeof ReadableStream !== "undefined" && source instanceof ReadableStream) return source;
  if (typeof source === "object" && source !== null && "body" in source) {
    const body = (source as { body: unknown }).body;
    if (typeof ReadableStream !== "undefined" && body instanceof ReadableStream) {
      return body as ReadableStream<Uint8Array>;
    }
    throw new Error("The response has no body to read events from.");
  }
  return null;
}

async function* readServerSentEvents(stream: ReadableStream<Uint8Array>): AsyncGenerator<unknown> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let data: string[] = [];
  const flush = (): unknown => {
    if (data.length === 0) return undefined;
    const event = parseJson(data.join("\n"));
    data = [];
    return event;
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r\n|\r|\n/);
      buffer = done ? "" : (lines.pop() ?? "");
      for (const line of lines) {
        if (line === "") {
          const event = flush();
          if (event !== undefined) yield event;
        } else if (line.startsWith("data:")) {
          data.push(line.slice(line.startsWith("data: ") ? 6 : 5));
        }
        // Otros campos SSE (event:, id:, retry:, comentarios) no hacen falta.
      }
      if (done) {
        const event = flush();
        if (event !== undefined) yield event;
        return;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

function parseJson(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed || trimmed === "[DONE]") return undefined;
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return undefined;
  }
}
