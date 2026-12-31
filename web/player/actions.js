export const click = (selector) => ({ kind: "click", selector });
export const type = (selector, text) => ({ kind: "type", selector, text });
export const press = (selector, key) => ({ kind: "press", selector, key });
export const see = (selector, text = "") => ({ kind: "see", selector, text });
export const pause = (ms) => ({ kind: "pause", ms });
export const callout = (text, ms = 2400) => ({ kind: "callout", text, ms });
export function previewURL(path, base) {
    const url = new URL(path, base);
    if (!["http:", "https:"].includes(url.protocol) ||
        url.origin !== new URL(base).origin ||
        url.username ||
        url.password) {
        throw new Error("Use a trusted same-origin HTTP(S) preview.");
    }
    return url.href;
}
const devices = {
    Tablet: { width: 768, height: 1024 },
    Phone: { width: 390, height: 760 },
};
export function readLink(url, ids, hasBefore) {
    const params = url.searchParams;
    const selected = Math.max(0, ids.indexOf(params.get("scene") ?? ""));
    const original = hasBefore && params.get("version") === "before";
    const size = params.get("viewport");
    const mode = size === "phone" ? "Phone" : size === "tablet" ? "Tablet" : "Desktop";
    return { selected, original, mode };
}
export function sceneLink(base, id, version, mode) {
    const url = new URL(base);
    url.searchParams.set("scene", id);
    if (version)
        url.searchParams.set("version", version);
    else
        url.searchParams.delete("version");
    url.searchParams.set("viewport", mode.toLowerCase());
    return url.href;
}
export function viewport(width, height, mode, compact) {
    if (compact)
        return { width, height, scale: 1 };
    if (mode !== "Desktop") {
        const device = devices[mode];
        return {
            ...device,
            scale: Math.min(1, width / device.width, height / device.height),
        };
    }
    const desktop = Math.max(width, 1180);
    const scale = width / desktop;
    return { width: desktop, height: height / scale, scale };
}
