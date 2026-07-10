import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

// onnxruntime-web's exports map blocks bundling its runtime files, so copy the
// asyncify build (the variant transformers.js loads) into public/ort/. Vite then
// serves them at <base>/ort/ in dev and copies them to docs/ort/ on build. The
// worker points onnxruntime at this dir via wasmPaths.
function copyOrtRuntime() {
	const files = [
		"ort-wasm-simd-threaded.asyncify.mjs",
		"ort-wasm-simd-threaded.asyncify.wasm",
	];
	const srcDir = join("node_modules", "onnxruntime-web", "dist");
	const destDir = join("public", "ort");
	return {
		name: "copy-ort-runtime",
		buildStart() {
			mkdirSync(destDir, { recursive: true });
			for (const file of files) {
				copyFileSync(join(srcDir, file), join(destDir, file));
			}
		},
		// onnxruntime-web's bundle contains a `new URL(...wasm, import.meta.url)`
		// that makes Rolldown emit a 23 MB hashed copy into assets/. We serve the
		// wasm from ort/ instead and override wasmPaths, so that copy is unused —
		// drop it to keep the committed docs/ output lean.
		closeBundle() {
			const assetsDir = join("docs", "assets");
			for (const file of readdirSync(assetsDir)) {
				if (file.endsWith(".wasm")) {
					rmSync(join(assetsDir, file));
				}
			}
		},
	};
}

export default defineConfig({
	base: "./",
	plugins: [copyOrtRuntime(), react(), tailwindcss()],
	build: {
		outDir: "docs",
	},
});
