import { test } from "node:test";
import assert from "node:assert/strict";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = promisify(execFile);
for (const reduced of [false, true]) {
	test(`browser scenarios, reduced motion: ${reduced}`, {
		skip: !process.env.CHROME,
	}, async () => {
		const profile = await mkdtemp(join(tmpdir(), "walkthrough-"));
		try {
			const { stdout } = await run(
				process.env.CHROME,
				[
					"--headless",
					"--disable-gpu",
					"--no-first-run",
					`--user-data-dir=${profile}`,
					...(reduced ? ["--force-prefers-reduced-motion"] : []),
					"--virtual-time-budget=90000",
					"--dump-dom",
					`http://127.0.0.1:8746/test.html?virtual&motion=${reduced ? 'reduce' : 'normal'}`,
				],
				{ timeout: 60000 },
			);
			assert.match(
				stdout,
				/<pre data-result="pass">/,
				stdout.match(/<pre[^>]*>(.*?)<\/pre>/s)?.[1],
			);
		} finally {
			await rm(profile, { recursive: true, force: true, maxRetries: 3 });
		}
	});
}
