import { playbackClock } from "./clock.js";
function visible(el) {
    return (el.isConnected &&
        el.getClientRects().length > 0 &&
        (el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ??
            (getComputedStyle(el).visibility === "visible" &&
                getComputedStyle(el).opacity !== "0")));
}
function enabled(el) {
    return (!el.matches(":disabled") && !el.closest("[inert],[aria-disabled=true]"));
}
async function find(doc, action, timeout, clock) {
    let remaining = timeout;
    do {
        await clock.wait(0);
        for (const el of doc.querySelectorAll(action.selector)) {
            if (!visible(el))
                continue;
            if (action.kind === "see") {
                // biome-ignore lint/performance/useDomNodeTextContent: hidden text must not satisfy a scene
                if (el.innerText.includes(action.text))
                    return el;
            }
            else if (enabled(el))
                return el;
        }
        await clock.wait(40);
        remaining -= 40;
    } while (remaining > 0);
    throw Error(`Timed out: ${action.kind} ${action.selector}${action.kind === "see" ? ` ${action.text}` : ""}`);
}
async function point(el, clock) {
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
        await clock.wait(380);
    }
    finally {
        ring.remove();
    }
}
async function write(el, text, calm, clock) {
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
    for (const letter of calm || !text ? [text] : [...text]) {
        await clock.wait(calm ? 0 : 55);
        if (!visible(el) || !enabled(el) || el.readOnly)
            throw Error("Field changed while typing.");
        el.setRangeText(letter, el.selectionStart ?? 0, el.selectionEnd ?? 0, "end");
        el.dispatchEvent(new win.InputEvent("input", {
            bubbles: true,
            data: letter,
            inputType: text ? "insertText" : "deleteContentBackward",
        }));
    }
}
function keydown(el, key) {
    const win = el.ownerDocument.defaultView;
    if (!win)
        throw Error("Preview closed.");
    el.focus();
    const handled = !el.dispatchEvent(new win.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    if (handled || key !== "Enter" || !visible(el) || !enabled(el))
        return;
    if (el instanceof win.HTMLInputElement)
        el.form?.requestSubmit();
    else if (el instanceof win.HTMLButtonElement)
        el.click();
}
export async function play(doc, actions, calm, timeout, signal, clock = playbackClock(signal), annotate = () => { }, onPaused = () => { }) {
    if (!calm)
        await clock.wait(650);
    for (const action of actions) {
        await clock.wait(0);
        if ("ms" in action) {
            if (action.kind === "callout")
                annotate(action.text);
            await clock.wait(action.ms);
            if (action.kind === "callout")
                annotate("");
        }
        else {
            const el = await find(doc, action, timeout, clock);
            signal.throwIfAborted();
            el.scrollIntoView({ block: "nearest", behavior: "instant" });
            if (action.kind !== "see") {
                if (!calm)
                    await point(el, clock);
                signal.throwIfAborted();
                if (!visible(el) || !enabled(el) || !el.matches(action.selector))
                    throw Error(`Target changed: ${action.selector}`);
                if (action.kind === "click")
                    el.click();
                else if (action.kind === "press")
                    keydown(el, action.key);
                else
                    await write(el, action.text, calm, clock);
            }
        }
        if (clock.finishAction())
            onPaused();
        if (!calm &&
            "selector" in action &&
            action.kind !== "see" &&
            action !== actions.at(-1))
            await clock.wait(400);
    }
}
