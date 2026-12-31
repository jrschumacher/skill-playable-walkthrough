export declare function playbackClock(signal: AbortSignal, speed?: number): {
    wait: (ms: number) => Promise<void>;
    pause(): void;
    resume(): void;
    step(): void;
    setSpeed(value: number): void;
    finishAction(): boolean;
};
