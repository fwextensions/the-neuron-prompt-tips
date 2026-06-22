import fs from "node:fs/promises";
import path from "node:path";

const TIPS_DIRS = ["tips-sample", "tips-2026-sample", "tips"];

const parseFrontmatter = (markdown) => {
	const normalized = markdown.replace(/\r\n/g, "\n");

	if (!normalized.startsWith("---\n")) {
		return {};
	}

	const endIndex = normalized.indexOf("\n---\n", 4);

	if (endIndex === -1) {
		return {};
	}

	const raw = normalized.slice(4, endIndex);
	const result = {};
	let currentKey = null;

	for (const line of raw.split("\n")) {
		const arrayItemMatch = line.match(/^\s+-\s+"?([^"]*)"?\s*$/);
		if (arrayItemMatch && currentKey) {
			if (!Array.isArray(result[currentKey])) {
				result[currentKey] = [];
			}
			result[currentKey].push(arrayItemMatch[1]);
			continue;
		}

		const keyMatch = line.match(/^([a-z_]+):\s*(.*)$/);
		if (keyMatch) {
			const [, key, value] = keyMatch;
			currentKey = key;
			if (value === "" || value === "[]") {
				result[key] = value === "[]" ? [] : "";
			} else if (value === "true" || value === "false") {
				result[key] = value === "true";
			} else if (/^-?\d+$/.test(value)) {
				result[key] = Number(value);
			} else {
				result[key] = value.replace(/^"|"$/g, "");
			}
		}
	}

	return result;
};

const main = async () => {
	let found = 0;

	for (const dir of TIPS_DIRS) {
		let fileNames;
		try {
			fileNames = await fs.readdir(dir);
		} catch {
			continue;
		}

		const mdFiles = fileNames
			.filter((f) => /^\d{4}-\d{2}-\d{2}.*\.md$/i.test(f))
			.sort();

		for (const fileName of mdFiles) {
			const filePath = path.join(dir, fileName);
			const markdown = await fs.readFile(filePath, "utf8");
			const frontmatter = parseFrontmatter(markdown);

			if (Array.isArray(frontmatter.custom_tags) && frontmatter.custom_tags.length > 0) {
				found += 1;
				console.log(`\n=== ${filePath} ===`);
				console.log(`custom_tags: ${frontmatter.custom_tags.join(", ")}`);
				if (frontmatter.custom_tag_rationale) {
					console.log(`rationale: ${frontmatter.custom_tag_rationale}`);
				}
				console.log("\n" + markdown);
			}
		}
	}

	if (found === 0) {
		console.log("No tips with non-empty custom_tags found.");
	} else {
		console.log(`\n\n--- ${found} tip(s) with custom tags ---`);
	}
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
