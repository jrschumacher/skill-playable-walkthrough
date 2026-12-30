export declare const click: (selector: string) => {
    readonly kind: "click";
    readonly selector: string;
};
export declare const type: (selector: string, text: string) => {
    readonly kind: "type";
    readonly selector: string;
    readonly text: string;
};
export declare const press: (selector: string, key: string) => {
    readonly kind: "press";
    readonly selector: string;
    readonly key: string;
};
export declare const see: (selector: string, text?: string) => {
    readonly kind: "see";
    readonly selector: string;
    readonly text: string;
};
export declare const pause: (ms: number) => {
    readonly kind: "pause";
    readonly ms: number;
};
export type Action = ReturnType<typeof click | typeof type | typeof press | typeof see | typeof pause>;
export type Scene = {
    title: string;
    hint?: string;
    actions: readonly Action[];
    beforeActions?: readonly Action[];
};
export type Options = {
    title: string;
    before?: string;
    after: string;
    scenes: readonly Scene[];
    timeout?: number;
};
export declare function previewURL(path: string, base: string): string;
declare const devices: {
    Tablet: {
        width: number;
        height: number;
    };
    Phone: {
        width: number;
        height: number;
    };
};
export type Viewport = "Desktop" | keyof typeof devices;
export declare function viewport(width: number, height: number, mode: Viewport, compact: boolean): {
    width: number;
    height: number;
    scale: number;
};
export {};
