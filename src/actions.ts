export const click = (selector: string) =>
	({ kind: "click", selector }) as const;
export const type = (selector: string, text: string) =>
	({ kind: "type", selector, text }) as const;
export const press = (selector: string, key: string) =>
	({ kind: "press", selector, key }) as const;
export const see = (selector: string, text = "") =>
	({ kind: "see", selector, text }) as const;
export const pause = (ms: number) => ({ kind: "pause", ms }) as const;
export const callout = (text: string, ms = 2400) =>
	({ kind: "callout", text, ms }) as const;
export type Action = ReturnType<
	| typeof click
	| typeof type
	| typeof press
	| typeof see
	| typeof pause
	| typeof callout
>;
export type Scene = {
	id?: string;
	title: string;
	hint?: string;
	actions: readonly Action[];
	beforeActions?: readonly Action[];
};
export type Theme = Partial<
	Record<
		| "ink"
		| "muted"
		| "panel"
		| "stage"
		| "accent"
		| "onAccent"
		| "hover"
		| "focus"
		| "font"
		| "headingFont"
		| "radius",
		string
	>
>;
export type Options = {
	deepLinks?: boolean;
	theme?: Theme | ((preview: Document) => Theme);
	title: string;
	before?: string;
	after: string;
	scenes: readonly Scene[];
	timeout?: number;
};

export function previewURL(path: string, base: string) {
	const url = new URL(path, base);
	if (
		!["http:", "https:"].includes(url.protocol) ||
		url.origin !== new URL(base).origin ||
		url.username ||
		url.password
	) {
		throw new Error("Use a trusted same-origin HTTP(S) preview.");
	}
	return url.href;
}

const devices = {
	Tablet: { width: 768, height: 1024 },
	Phone: { width: 390, height: 760 },
};
export type Viewport = "Desktop" | keyof typeof devices;

export function readLink(url: URL, ids: string[], hasBefore: boolean) {
	const params = url.searchParams;
	const selected = Math.max(0, ids.indexOf(params.get("scene") ?? ""));
	const original = hasBefore && params.get("version") === "before";
	const size = params.get("viewport");
	const mode: Viewport =
		size === "phone" ? "Phone" : size === "tablet" ? "Tablet" : "Desktop";
	return { selected, original, mode };
}

export function sceneLink(
	base: string,
	id: string,
	version: string,
	mode: Viewport,
) {
	const url = new URL(base);
	url.searchParams.set("scene", id);
	if (version) url.searchParams.set("version", version);
	else url.searchParams.delete("version");
	url.searchParams.set("viewport", mode.toLowerCase());
	return url.href;
}

export function viewport(
	width: number,
	height: number,
	mode: Viewport,
	compact: boolean,
) {
	if (compact) return { width, height, scale: 1 };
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
