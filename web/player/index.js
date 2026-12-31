import { previewURL, readLink, sceneLink, viewport, } from "./actions.js";
import { play } from "./play.js";
import { playbackClock } from "./clock.js";
export { callout, click, type, press, see, pause, } from "./actions.js";
function applyTheme(shell, theme) {
    const keys = [
        "ink",
        "muted",
        "panel",
        "stage",
        "accent",
        "onAccent",
        "hover",
        "focus",
        "font",
        "headingFont",
        "radius",
    ];
    for (const key of keys) {
        const value = theme[key];
        if (value)
            shell.style.setProperty(`--${key}`, value);
        else
            shell.style.removeProperty(`--${key}`);
    }
}
function node(tag, text = "") {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
}
function choices(label, labels, initial, onChange) {
    const group = node("div");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", label);
    const buttons = labels.map((name, index) => {
        const button = node("button", name);
        button.type = "button";
        button.setAttribute("aria-pressed", String(initial === index));
        button.onclick = () => {
            for (const other of buttons)
                other.setAttribute("aria-pressed", String(other === button));
            onChange(index);
        };
        group.append(button);
        return button;
    });
    return group;
}
export function walkthrough(root, options) {
    const { scenes, title, timeout = 6000 } = options;
    if (!scenes.length || !Number.isFinite(timeout) || timeout <= 0)
        throw Error("Provide scenes and a positive timeout.");
    const after = previewURL(options.after, location.href);
    const before = options.before && previewURL(options.before, location.href);
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const modes = ["Desktop", "Tablet", "Phone"];
    const ids = scenes.map((scene, i) => scene.id ?? String(i + 1));
    if (options.deepLinks &&
        (new Set(ids).size !== ids.length || ids.includes("")))
        throw Error("Use unique nonempty scene IDs.");
    let { mode, original, selected } = readLink(new URL(options.deepLinks ? location.href : location.origin), ids, Boolean(before));
    let manual = calm.matches;
    let run = new AbortController();
    const shell = node("div");
    shell.className = "walkthrough";
    const theme = options.theme;
    if (theme && typeof theme !== "function")
        applyTheme(shell, theme);
    const rail = node("aside"), stage = node("section"), bar = node("header"), view = node("div");
    const status = node("footer");
    status.setAttribute("role", "status");
    view.className = "wt-view";
    const list = choices("Scenes", scenes.map((s) => s.title), selected, (i) => {
        selected = i;
        replay();
    });
    list.className = "wt-scenes";
    scenes.forEach((scene, i) => {
        if (scene.hint)
            list.children[i]?.append(node("small", scene.hint));
    });
    rail.append(node("h1", title), node("p", "Choose a scene to replay. Click or type in the preview to take over."), list);
    if (before)
        bar.append(choices("Version", ["Before", "After"], original ? 0 : 1, (i) => {
            original = i === 0;
            replay();
        }));
    const size = choices("Viewport", modes, modes.indexOf(mode), (i) => {
        mode = modes[i] ?? "Desktop";
        replay();
    });
    size.className = "wt-size";
    bar.append(choices("Playback", ["Play", "Manual"], Number(manual), (i) => {
        manual = i === 1;
        replay();
    }), size);
    const controls = node("div");
    controls.className = "wt-controls";
    const toggle = node("button", "Pause");
    const step = node("button", "Step");
    toggle.type = "button";
    step.type = "button";
    const speed = node("select");
    speed.setAttribute("aria-label", "Playback speed");
    for (const rate of [0.5, 1, 1.5, 2])
        speed.add(new Option(`${rate}×`, String(rate)));
    speed.value = "1";
    controls.append(toggle, step, speed);
    const footer = node("div");
    footer.className = "wt-footer";
    footer.append(status, controls);
    stage.append(bar, view, footer);
    const layout = node("div");
    layout.className = "wt-layout";
    layout.append(rail, stage);
    shell.append(layout);
    root.replaceChildren(shell);
    function fit() {
        const frame = view.querySelector("iframe");
        if (!frame || !view.clientWidth || !view.clientHeight)
            return;
        const { width, height, scale } = viewport(view.clientWidth, view.clientHeight, mode, size.offsetWidth === 0);
        Object.assign(frame.style, {
            width: `${width}px`,
            height: `${height}px`,
            scale: String(scale),
            left: `${(view.clientWidth - width * scale) / 2}px`,
        });
    }
    const observer = new ResizeObserver(fit);
    observer.observe(view);
    function replay() {
        run.abort();
        const controller = new AbortController();
        run = controller;
        const { signal } = controller;
        const clock = playbackClock(signal, Number(speed.value));
        const note = node("div");
        note.className = "wt-note";
        note.setAttribute("role", "status");
        note.hidden = true;
        toggle.textContent = "Pause";
        toggle.disabled = manual;
        step.disabled = true;
        speed.onchange = () => clock.setSpeed(Number(speed.value));
        function paused() {
            toggle.textContent = "Resume";
            step.disabled = false;
            status.textContent = "Paused";
        }
        toggle.onclick = () => {
            if (toggle.textContent === "Pause") {
                clock.pause();
                paused();
            }
            else {
                clock.resume();
                toggle.textContent = "Pause";
                step.disabled = true;
                status.textContent = "Playing";
            }
        };
        step.onclick = () => {
            step.disabled = true;
            status.textContent = "Playing one action";
            clock.step();
        };
        const scene = scenes[selected];
        if (!scene)
            throw Error("Unknown scene.");
        if (options.deepLinks) {
            const version = before ? (original ? "before" : "after") : "";
            const href = sceneLink(location.href, ids[selected] ?? "1", version, mode);
            if (href !== location.href)
                history.replaceState(history.state, "", href);
        }
        const actions = original
            ? (scene.beforeActions ?? scene.actions)
            : scene.actions;
        const frame = node("iframe");
        // A form can render before slow images finish and load fires.
        frame.inert = true;
        frame.title = `${title}: ${scene.title}${before ? (original ? " (Before)" : " (After)") : ""}`;
        status.textContent = "Loading preview…";
        function stop(message) {
            if (signal.aborted)
                return;
            controller.abort();
            status.textContent = message;
        }
        const timer = setTimeout(() => stop("Preview timed out. Choose the scene to retry."), timeout);
        signal.addEventListener("abort", () => {
            clearTimeout(timer);
            frame.inert = false;
            toggle.disabled = true;
            step.disabled = true;
            note.hidden = true;
        }, { once: true });
        function takeOver(event) {
            if (event.isTrusted)
                stop("You’re in control. Choose a scene to replay.");
        }
        if (!manual)
            shell.addEventListener("keydown", (event) => {
                if (event.key === "Tab" &&
                    !toggle.disabled &&
                    toggle.textContent === "Pause") {
                    clock.pause();
                    paused();
                }
            }, { capture: true, signal });
        frame.addEventListener("load", async () => {
            clearTimeout(timer);
            const doc = frame.contentDocument;
            if (!doc)
                return stop("Cannot access preview. Check its origin and framing policy.");
            if (typeof theme === "function") {
                try {
                    applyTheme(shell, theme(doc));
                }
                catch (error) {
                    applyTheme(shell, {});
                    return stop(`Theme failed: ${String(error)}. Choose the scene to retry.`);
                }
            }
            if (manual)
                return stop("Manual mode. Choose Play to restart.");
            for (const event of [
                "pointerdown",
                "keydown",
                "wheel",
                "beforeinput",
            ]) {
                doc.addEventListener(event, takeOver, { capture: true, signal });
            }
            frame.inert = false;
            frame.addEventListener("load", () => stop("Preview navigated. Choose a scene to restart."), { signal });
            if (toggle.textContent === "Pause")
                status.textContent = `Playing · ${scene.title}`;
            try {
                await play(doc, actions, calm.matches, timeout, signal, clock, (text) => {
                    note.textContent = text;
                    note.hidden = !text;
                }, paused);
                stop("Finished. Try it yourself or replay a scene.");
            }
            catch (error) {
                stop(`${String(error)}. Choose the scene to retry.`);
            }
        }, { once: true, signal });
        frame.src = original && before ? before : after;
        view.replaceChildren(frame, note);
        fit();
    }
    replay();
    return {
        replay,
        destroy() {
            run.abort();
            observer.disconnect();
            shell.remove();
        },
    };
}
