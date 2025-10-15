import { nanoid } from "nanoid";

export type SseEvent = {
  id?: string;
  event?: string;
  data: string;
};

const KEY = Symbol.for("next-sse-handler.v1");

declare global {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  var __NEXT_SSE_HANDLER__: SseHandler;
}

export class SseHandler {
  subscribers = new Set<(evt: SseEvent) => void>();
  lastEvent: SseEvent | null = null;

  publish(evt: SseEvent) {
    this.lastEvent = evt;
    for (const notify of Array.from(this.subscribers)) {
      try {
        notify(evt);
      } catch (err) {
        console.error("SSE subscriber error:", err);
      }
    }
  }

  subscribe(fn: (evt: SseEvent) => void) {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  static formatSse(evt: SseEvent) {
    const lines: string[] = [];
    if (evt.id) lines.push(`id: ${evt.id}`);
    if (evt.event) lines.push(`event: ${evt.event}`);

    let payload = evt.data;

    for (const line of payload.split("\n")) lines.push(`data: ${line}`);
    lines.push("");
    return lines.join("\n") + "\n";
  }

  static createMessage(data: unknown, event = "message") {
    return { id: nanoid(), event, data } as SseEvent;
  }
}

// attach singleton to global via Symbol key
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const g: any = globalThis as any;
if (!g[KEY]) {
  g[KEY] = new SseHandler();
}

export const getSseHandler = () => g[KEY] as SseHandler;
export const sseHandler = getSseHandler();
export const subscribe = (fn: (e: SseEvent) => void) =>
  sseHandler.subscribe(fn);
export const publish = (evt: SseEvent) => sseHandler.publish(evt);
export const formatSse = SseHandler.formatSse;
export const createMessage = SseHandler.createMessage;

export default sseHandler;
