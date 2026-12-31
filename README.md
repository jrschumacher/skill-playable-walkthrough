# Playable walkthrough

Show a task in a working web app. Let the viewer interrupt it, try their own input, and replay the same task against another build. The [agent skill](SKILL.md) and the TypeScript player ship together. The browser runs plain ES modules with **zero package dependencies**.

## Try the examples

Open the [seat comparison](https://jrschumacher.github.io/skill-playable-walkthrough/?scene=reserve&version=after&viewport=desktop) or [palette tour](https://jrschumacher.github.io/skill-playable-walkthrough/tour.html) on GitHub Pages. To run locally:

```sh
git clone https://github.com/jrschumacher/skill-playable-walkthrough.git
cd skill-playable-walkthrough
python3 -m http.server 8746 --bind 127.0.0.1 --directory web
```

- [Seat selection](http://127.0.0.1:8746/) compares automatic assignment with choosing a window seat. Select **Before**, then **After**. Click in the form while the name is being typed to take over.
- [Palette tour](http://127.0.0.1:8746/tour.html) drives a single app. Pick a color to replay a scene.

Both examples use fictional, in-memory data. No account or build step is required. Use an HTTP server because browsers restrict modules and frame access on `file:` URLs.

## Use with an agent

Point the agent to this checkout's `SKILL.md`, or install the whole checkout as `playable-walkthrough` in a supported skills directory. For example, from the repo root on macOS or Linux:

```sh
mkdir -p "$HOME/.agents/skills"
dest="$HOME/.agents/skills/playable-walkthrough"
if [ ! -e "$dest" ] && [ ! -L "$dest" ]; then ln -s "$PWD" "$dest"; fi
```

This leaves existing installations alone. The skill needs its `web/` resources. Try asking: “Use playable-walkthrough to compare the checkout flow in these two local builds. Include a declined payment using fake data.”

## Embed the player

Copy [web/player](web/player) beside your demo page. Give the mount point a height. Change the preview path and selectors to match your app.

```html
<link rel="stylesheet" href="./player/style.css">
<main id="demo" style="height: 100dvh"></main>
<script type="module">
  import { walkthrough, click, see } from './player/index.js';
  const player = walkthrough(document.querySelector('#demo'), {
    title: 'Mix a palette',
    after: './palette.html',
    scenes: [{ title: 'Try Lagoon', actions: [click('#Lagoon'), see('output', 'Lagoon')] }]
  });
</script>
```

`after` is the default preview. Add `before` for a version switch. Every scene has a `title`, optional `hint`, and `actions`. Optional `beforeActions` replace the sequence on the earlier version. The player returns `replay()` and `destroy()`. Call `destroy()` before remounting.

| Action | Behavior |
| --- | --- |
| `click(selector)` | Activates the first visible, enabled match. |
| `type(selector, text)` | Selects existing text and types into an input or textarea that supports text selection. Dispatches input events. |
| `press(selector, key)` | Sends a cancelable keydown. Unhandled Enter submits an input's form or clicks a button. |
| `see(selector, text?)` | Waits for a visible match containing the given rendered text. |
| `pause(ms)` | Leaves time to read a result. |
| `callout(text, ms = 2400)` | Displays a temporary caption over the preview. The caption accepts plain text. |

Select **Pause** to hold the script, then **Step** to complete one action or **Resume** to continue. The speed menu changes the pace from 0.5× to 2×. These controls affect the script only. The app's own timers and animations keep running. Keyboard navigation with Tab in the controls pauses playback. Interacting with the loaded preview ends automation for that run.

## Share a scene

Set `deepLinks: true` on one player per page and give each scene a unique, stable `id`, such as `rename`. Without IDs, scenes use their one-based positions. Copy the address bar after choosing a scene, version and viewport. For example, [edit the passenger in the earlier tablet view](https://jrschumacher.github.io/skill-playable-walkthrough/?scene=rename&version=before&viewport=tablet). The link starts the scene from scratch. It doesn't include manual edits or playback progress. The player preserves unrelated query parameters and the fragment. Review the complete URL before sharing. A loopback URL works only on a machine serving the demo locally.

## Export a portable ZIP

From the checkout, run `python3 scripts/export.py` for the examples, or `python3 scripts/export.py path/to/demo review.zip` for a custom demo. Requires Python 3.9+ with no extra packages. Use a clean static directory with `index.html`, `player/` and all required assets. Use relative asset URLs. The exporter packages the directory, excluding root `test.html`, type declarations and source maps. It rejects symlinks, hidden paths and some sensitive file types. Review the contents for secrets and external requests yourself. Existing archives are never overwritten.

Extract the archive and follow `START.txt` to serve `site/` on loopback. No checkout, package install, or build is needed to run the exported examples.

`timeout` defaults to 6000 ms per load or lookup. Choose a scene to retry after an error. Replay and selecting a different version, mode, or size reload the frame. Reduced motion starts in Manual mode.

Choose **Desktop** (at least 1180 pixels wide), **Tablet** (768 × 1024), or **Phone** (390 × 760). The player scales the viewport to fit without emulating touch input. At container widths of 860 pixels or less, it hides the size controls and uses the available width. Widening the container restores the selected size without restarting the scene.

## Match the preview's theme

Pass a `theme` object to `walkthrough()` to keep the controls consistent across versions. The [palette tour](web/tour.html) uses this approach. Omit `theme` to keep the dark default.

```js
const theme = {
  panel: '#f8f3e6', stage: '#e4dece', ink: '#152f32', muted: '#405753',
  accent: '#184b47', onAccent: 'white', hover: '#dedac8', focus: '#184b47',
  font: 'system-ui, sans-serif', headingFont: 'Georgia, serif', radius: '6px'
};
```

To use each build's own styles, pass a synchronous function instead. The player calls it with the preview document on each frame load, including Manual mode. The [train demo](web/index.html) reads the page background, text, heading font and primary button styles this way. Changes inside the app after load do not trigger another read.

```js
function theme(preview) {
  const primary = preview.querySelector('[data-primary]');
  if (!primary) return {};
  const style = getComputedStyle(primary);
  return { accent: style.backgroundColor, onAccent: style.color, radius: style.borderRadius };
}
```

Use CSS values. Each player styles only its own shell. Missing keys use the defaults. Load custom fonts in the host page too. Check text, hover, selection and focus contrast against both the rail (`panel`) and the area around the preview (`stage`).

## Integration limits

Use trusted, disposable, same-origin pages **on a dedicated preview origin**. The player reads and operates the frame DOM. A framed app can also access its parent, cookies, storage, and the network. Reloading resets in-memory state only. Isolate sample data and disable real side effects in the app. Check the browser network log before sharing.

Each scene runs in one document. Full page navigation ends playback. Selectors do not cross shadow roots or nested frames. Synthetic actions cannot grant user activation. Native pickers, privileged APIs, rich text editors, and some controlled inputs need app-specific support. Verify real outcomes with `see`.

## Develop and test

The project uses a standalone TypeScript compiler, Node's test runner, and an optional Chrome executable. Tool versions are in `mise.toml`. No package install is needed.

```sh
mise install
mise exec -- npm run build
mise exec -- npm test
```

Keep the example server running and set `CHROME` to the absolute path of Chrome or Chromium to include automated browser tests:

```sh
CHROME="/path/to/chrome" mise exec -- npm test
```

Open [the browser checks](http://127.0.0.1:8746/test.html) in a foreground tab to also test live resizing and restoration. Chrome's virtual clock tests fixed sizes separately because it can advance before a resize is painted. Edit `src/` and `web/player/style.css`, rebuild, and commit the generated `.js` and `.d.ts` files with the source.
