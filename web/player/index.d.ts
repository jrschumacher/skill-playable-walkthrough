import { type Options } from "./actions.js";
export { callout, click, type, press, see, pause, type Options, type Action, type Scene, type Theme, } from "./actions.js";
export declare function walkthrough(root: HTMLElement, options: Options): {
    replay: () => void;
    destroy(): void;
};
