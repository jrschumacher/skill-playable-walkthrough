import { test } from "node:test";
import assert from "node:assert/strict";
import { previewURL, viewport } from "../web/player/actions.js";

test("preview paths stay on the same HTTP origin", () => {
	const base = "http://localhost:3000/demo/";
	assert.equal(previewURL("./a?old", base), `${base}a?old`);
	for (const path of [
		"//other.test/",
		"https://localhost:3000",
		"http://localhost:3001",
		"data:,example",
		"javascript:void(0)",
		"file:///x",
	]) {
		assert.throws(() => previewURL(path, base));
	}
});

test("desktop keeps its breakpoint, phone fits, compact hosts use natural size", () => {
	assert.deepEqual(viewport(590, 400, false, false), {
		width: 1180,
		height: 800,
		scale: 0.5,
	});
	assert.deepEqual(viewport(800, 380, true, false), {
		width: 390,
		height: 760,
		scale: 0.5,
	});
	assert.deepEqual(viewport(375, 500, false, true), {
		width: 375,
		height: 500,
		scale: 1,
	});
});
