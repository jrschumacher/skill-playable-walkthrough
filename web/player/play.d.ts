import type { Action } from "./actions.js";
export declare function play(doc: Document, actions: readonly Action[], calm: boolean, timeout: number, signal: AbortSignal, clock?: {
    wait: (ms: number) => Promise<void>;
    pause(): void;
    resume(): void;
    step(): void;
    setSpeed(value: number): void;
    finishAction(): boolean;
}, annotate?: (text: string) => void, onPaused?: () => void): Promise<void>;
