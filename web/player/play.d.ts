import type { Action } from "./actions.js";
export declare function play(doc: Document, actions: readonly Action[], calm: boolean, timeout: number, signal: AbortSignal): Promise<void>;
