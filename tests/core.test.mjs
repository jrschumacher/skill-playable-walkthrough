import { test } from "node:test";
import assert from "node:assert/strict";
import {
	previewURL,
	viewport,
	readLink,
	sceneLink,
} from "../web/player/actions.js";

test("links round-trip choices without replacing unrelated state", () => {
	const base = "https://demo.example/path?lang=en#intro";
	const url = new URL(sceneLink(base, "a & b", "before", "Tablet"));
	assert.equal(url.hash, "#intro");
	assert.equal(url.searchParams.get("lang"), "en");
	assert.deepEqual(readLink(url, ["first", "a & b"], true), {
		selected: 1,
		original: true,
		mode: "Tablet",
	});
	url.searchParams.set("viewport", "other");
	assert.deepEqual(readLink(url, ["first"], false), {
		selected: 0,
		original: false,
		mode: "Desktop",
	});
});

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

test("desktop keeps its breakpoint and fixed viewports fit both axes", () => {
	assert.deepEqual(viewport(590, 400, "Desktop", false), {
		width: 1180,
		height: 800,
		scale: 0.5,
	});
	assert.deepEqual(viewport(800, 380, "Phone", false), {
		width: 390,
		height: 760,
		scale: 0.5,
	});
	assert.deepEqual(viewport(384, 800, "Tablet", false), {
		width: 768,
		height: 1024,
		scale: 0.5,
	});
	assert.equal(viewport(900, 768, "Tablet", false).scale, 0.75);
	assert.equal(viewport(1000, 1200, "Tablet", false).scale, 1);
});

test("compact hosts override the selected device", () => {
	assert.deepEqual(viewport(375, 500, "Tablet", true), {
		width: 375,
		height: 500,
		scale: 1,
	});
});
