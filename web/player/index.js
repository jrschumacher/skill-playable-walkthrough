import { previewURL, viewport, } from "./actions.js";
import { play } from "./play.js";
export { click, type, press, see, pause, } from "./actions.js";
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
    let mode = "Desktop";
    let manual = calm.matches, original = false, selected = 0;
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
    const list = choices("Scenes", scenes.map((s) => s.title), 0, (i) => {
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
        bar.append(choices("Version", ["Before", "After"], 1, (i) => {
            original = i === 0;
            replay();
        }));
    const size = choices("Viewport", modes, 0, (i) => {
        mode = modes[i] ?? "Desktop";
        replay();
    });
    size.className = "wt-size";
    bar.append(choices("Playback", ["Play", "Manual"], Number(manual), (i) => {
        manual = i === 1;
        replay();
    }), size);
    stage.append(bar, view, status);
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
        const scene = scenes[selected];
        if (!scene)
            throw Error("Unknown scene.");
        const actions = original
            ? (scene.beforeActions ?? scene.actions)
            : scene.actions;
        const frame = node("iframe");
        frame.title = `${title}: ${scene.title}${before ? (original ? " (Before)" : " (After)") : ""}`;
        status.textContent = "Loading preview…";
        function stop(message) {
            if (signal.aborted)
                return;
            controller.abort();
            status.textContent = message;
        }
        const timer = setTimeout(() => stop("Preview timed out. Choose the scene to retry."), timeout);
        signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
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
                doc.addEventListener(event, (e) => {
                    if (e.isTrusted)
                        stop("You’re in control. Choose a scene to replay.");
                }, { capture: true, signal });
            }
            frame.addEventListener("load", () => stop("Preview navigated. Choose a scene to restart."), { signal });
            status.textContent = `Playing · ${scene.title}`;
            try {
                await play(doc, actions, calm.matches, timeout, signal);
                stop("Finished. Try it yourself or replay a scene.");
            }
            catch (error) {
                stop(`${String(error)}. Choose the scene to retry.`);
            }
        }, { once: true, signal });
        frame.src = original && before ? before : after;
        view.replaceChildren(frame);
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
