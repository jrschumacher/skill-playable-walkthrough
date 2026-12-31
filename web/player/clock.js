// One sequential player owns the clock. Interrupt waits on pause, speed changes or teardown.
export function playbackClock(signal, speed = 1) {
    let paused = false;
    let stepping = false;
    let wake;
    signal.addEventListener("abort", () => wake?.(), { once: true });
    async function wait(ms) {
        let remaining = ms;
        while (paused || remaining > 0) {
            signal.throwIfAborted();
            const rate = paused ? 0 : speed;
            const start = performance.now();
            await new Promise((resolve) => {
                const timer = rate
                    ? setTimeout(resolve, Math.ceil(remaining / rate))
                    : undefined;
                wake = () => {
                    clearTimeout(timer);
                    resolve();
                };
            });
            wake = undefined;
            remaining -= (performance.now() - start) * rate;
        }
        signal.throwIfAborted();
    }
    return {
        wait,
        pause() {
            paused = true;
            stepping = false;
            wake?.();
        },
        resume() {
            paused = false;
            stepping = false;
            wake?.();
        },
        step() {
            paused = false;
            stepping = true;
            wake?.();
        },
        setSpeed(value) {
            speed = value;
            wake?.();
        },
        finishAction() {
            if (!stepping)
                return false;
            stepping = false;
            paused = true;
            return true;
        },
    };
}
