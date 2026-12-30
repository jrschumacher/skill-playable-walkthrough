export const click = (selector) => ({ kind: "click", selector });
export const type = (selector, text) => ({ kind: "type", selector, text });
export const press = (selector, key) => ({ kind: "press", selector, key });
export const see = (selector, text = "") => ({ kind: "see", selector, text });
export const pause = (ms) => ({ kind: "pause", ms });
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
export function viewport(width, height, phone, compact) {
    if (compact)
        return { width, height, scale: 1 };
    if (phone)
        return {
            width: 390,
            height: 760,
            scale: Math.min(1, width / 390, height / 760),
        };
    const desktop = Math.max(width, 1180);
    const scale = width / desktop;
    return { width: desktop, height: height / scale, scale };
}
