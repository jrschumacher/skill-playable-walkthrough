async function delay(ms, signal) {
    signal.throwIfAborted();
    await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            signal.removeEventListener("abort", cancel);
            resolve();
        }, ms);
        function cancel() {
            clearTimeout(timer);
            reject(signal.reason);
        }
        signal.addEventListener("abort", cancel, { once: true });
    });
    signal.throwIfAborted();
}
async function find(doc, action, timeout, signal) {
    const end = performance.now() + timeout;
    do {
        signal.throwIfAborted();
        for (const el of doc.querySelectorAll(action.selector)) {
            if (!el.getClientRects().length ||
                getComputedStyle(el).visibility !== "visible")
                continue;
            if (action.kind === "see") {
                // biome-ignore lint/performance/useDomNodeTextContent: hidden text must not satisfy a scene
                if (el.innerText.includes(action.text))
                    return el;
            }
            else if (!el.matches(":disabled,[aria-disabled=true]"))
                return el;
        }
        await delay(40, signal);
    } while (performance.now() < end);
    throw Error(`Timed out: ${action.kind} ${action.selector}${action.kind === "see" ? ` ${action.text}` : ""}`);
}
async function point(el, signal) {
    const box = el.getBoundingClientRect();
    const ring = el.ownerDocument.createElement("span");
    Object.assign(ring.style, {
        position: "fixed",
        pointerEvents: "none",
        zIndex: "2147483647",
        borderRadius: "50%",
        width: "30px",
        height: "30px",
        border: "2px solid #136457",
        background: "#92ffcf99",
        left: `${box.left + box.width / 2 - 17}px`,
        top: `${box.top + box.height / 2 - 17}px`,
    });
    (el.closest("dialog[open]") ?? el.ownerDocument.body).append(ring);
    ring.animate({ scale: [1.3, 0.75], opacity: [1, 0.3] }, 380);
    try {
        await delay(380, signal);
    }
    finally {
        ring.remove();
    }
}
async function write(el, text, calm, signal) {
    const win = el.ownerDocument.defaultView;
    if (!win ||
        !(el instanceof win.HTMLInputElement ||
            el instanceof win.HTMLTextAreaElement) ||
        el.readOnly ||
        el.selectionStart === null) {
        throw Error("Choose an editable text field with selection support.");
    }
    el.focus();
    el.select();
    for (const letter of calm ? [text] : [...text]) {
        if (!calm)
            await delay(55, signal);
        signal.throwIfAborted();
        if (!el.isConnected)
            throw Error("Field was replaced while typing.");
        el.setRangeText(letter, el.selectionStart ?? 0, el.selectionEnd ?? 0, "end");
        el.dispatchEvent(new win.InputEvent("input", {
            bubbles: true,
            data: letter,
            inputType: "insertText",
        }));
    }
}
function keydown(el, key) {
    const win = el.ownerDocument.defaultView;
    if (!win)
        throw Error("Preview closed.");
    el.focus();
    const handled = !el.dispatchEvent(new win.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    if (handled || key !== "Enter" || !el.isConnected)
        return;
    if (el instanceof win.HTMLInputElement)
        el.form?.requestSubmit();
    else if (el instanceof win.HTMLButtonElement)
        el.click();
}
export async function play(doc, actions, calm, timeout, signal) {
    if (!calm)
        await delay(650, signal);
    for (const action of actions) {
        if (action.kind === "pause") {
            await delay(action.ms, signal);
            continue;
        }
        const el = await find(doc, action, timeout, signal);
        signal.throwIfAborted();
        el.scrollIntoView({ block: "nearest", behavior: "instant" });
        if (action.kind === "see")
            continue;
        if (!calm)
            await point(el, signal);
        signal.throwIfAborted();
        if (!el.isConnected)
            throw Error(`Target changed: ${action.selector}`);
        if (action.kind === "click")
            el.click();
        else if (action.kind === "press")
            keydown(el, action.key);
        else
            await write(el, action.text, calm, signal);
        if (!calm)
            await delay(400, signal);
    }
}
