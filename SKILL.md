---
name: playable-walkthrough
description: Create a replayable, interactive web app tour or before-and-after comparison. Use when someone wants to see a UI change in motion, compare desktop, tablet, and phone layouts, or take over a live sample app.
---

# Playable walkthrough

Use the bundled player in `web/player/`. Paths here are relative to this skill. Start from `web/tour.html` for a single app or `web/index.html` for a comparison. Read only the example you need. The browser modules are ready to copy. Keep scene definitions in the demo, outside the library.

## Pick a task and prepare the previews

1. Choose a short user task and an observable result. For comparisons, identify both revisions or supplied builds. Verify the behavior in each. Label prototypes and reconstructed states. Omit `before` when there's only one version.
2. Work in a clean demo directory. Copy `web/player/` into it as `player/`. Copy the chosen example HTML to `index.html` and replace its sample configuration. Put trusted, runnable app builds in sibling folders under the demo root. Keep asset paths relative to each build or configure its base path.
3. Use the working app's controls and styles. Provide in-memory sample data that resets on each page load. Stub auth, writes, analytics, and external services. Block external requests in the preview build. Inspect untrusted source before running it. Never use live credentials or point a scene at production.
4. Serve only the demo directory on loopback. The host and frames must share a scheme, host, and port. If the app cannot be embedded safely, explain why and offer a clearly labeled local prototype. Do not bypass framing policies.

## Match the app

Set `theme` from the app's palette, typography and button radius. Use the static object in `web/tour.html` for a stable surround across versions. When the player should follow each version, use the `theme(preview)` callback in `web/index.html` to read computed styles at frame load. Replace sample selectors with controls present in both builds and provide fallbacks. Check selected text, hover and keyboard focus contrast. Keep fonts local and load them in the host as well.

## Write the scenes

Give each scene a verb, a short hint about the outcome, and a fresh starting state. Preserve the same task, sample input, and stopping point across versions. Include a case that stays the same when it helps explain the change.

```js
import { walkthrough, type, press, see } from './player/index.js';
const search = [type('#query', 'cedar'), press('#query', 'Enter')];
walkthrough(document.querySelector('main'), {
  title: 'Find a tree', before: './old/', after: './new/',
  scenes: [{
    title: 'Search by common name',
    hint: 'Compare which names the results include.',
    beforeActions: [...search, see('#results', 'No matches')],
    actions: [...search, see('#results', 'Western red cedar')]
  }]
});
```

Use `click(selector)` for a real control and `type(selector, text)` to replace an editable field. Prefer stable IDs and data attributes. Use `see(selector, text)` to wait for a visible result. Reserve `pause(ms)` for reading time. Use `beforeActions` only where the old path differs. When a feature is absent, show where the older workflow stops. Never inject a result into the app to make a check pass.

## Test and present

For a standalone page, set `deepLinks: true` and assign stable scene IDs. Verify a copied URL opens the intended version, viewport and scene. For embedded players, leave URL handling to the host unless requested. Use `callout(text, ms)` sparingly for a change the action alone cannot explain. Check that it leaves the target visible on a phone.

- Play every scene on Desktop, Tablet, and Phone for each version. Inspect the rendered result independently of the footer. Check that narrow hosts hide the size controls and use the available width. Check keyboard controls, reduced motion, console errors, and unexpected requests.
- Replay twice and change versions during playback. Type into the preview mid-scene. Verify that your edit survives past the scheduled end. Check that manual mode lets a reviewer complete the task.
- Open the tested preview and provide a durable folder or zip plus the launch command. State which versions were used, what was simulated, and what remains untested. Suggest one comparison to try. Publish only when authorized.
- To export, run `python3 scripts/export.py /path/to/clean-demo /path/to/review.zip` from the skill directory. Inspect the ZIP and test an extracted copy using `START.txt` before sharing.
