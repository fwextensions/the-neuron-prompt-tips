import fs from "node:fs/promises";
import path from "node:path";

const DEFAULT_TIPS_DIR = "tips";
const DEFAULT_OUTPUT_FILE = "public/data/tips.json";
const DEFAULT_SCHEMA_FILE = "prompts/tip-analysis-schema.json";
const DEFAULT_SCHEMA_OUTPUT_FILE = "public/data/analysis-schema.json";

const parseArgs = (argv) => {
	const options = {
		tipsDir: DEFAULT_TIPS_DIR,
		outputFile: DEFAULT_OUTPUT_FILE,
		schemaFile: DEFAULT_SCHEMA_FILE,
		schemaOutputFile: DEFAULT_SCHEMA_OUTPUT_FILE,
	};

	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		const next = argv[index + 1];

		if (arg === "--tips") {
			options.tipsDir = requireValue(arg, next);
			index += 1;
		} else if (arg === "--out") {
			options.outputFile = requireValue(arg, next);
			index += 1;
		} else if (arg === "--schema") {
			options.schemaFile = requireValue(arg, next);
			index += 1;
		} else if (arg === "--schema-out") {
			options.schemaOutputFile = requireValue(arg, next);
			index += 1;
		} else if (arg === "--help" || arg === "-h") {
			printHelp();
			process.exit(0);
		} else {
			throw new Error(`Unknown argument: ${arg}`);
		}
	}

	return options;
};

const requireValue = (arg, value) => {
	if (!value || value.startsWith("--")) {
		throw new Error(`${arg} requires a value`);
	}

	return value;
};

const normalizeLine = (value) => value
	.replace(/\s+/g, " ")
	.trim();

const stripFrontmatter = (markdown) => {
	const normalized = markdown.replace(/\r\n/g, "\n");

	if (!normalized.startsWith("---\n")) {
		return normalized;
	}

	const endIndex = normalized.indexOf("\n---\n", 4);

	return endIndex === -1
		? normalized
		: normalized.slice(endIndex + 5).replace(/^\n+/, "");
};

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

const ANALYSIS_KEYS = [
	"problem_tags",
	"technique_tags",
	"artifact_type",
	"agency_level",
	"verification_level",
	"user_technical_proficiency",
	"execution_temporality",
	"data_permeability",
	"infrastructure_durability",
	"context_strategy",
	"tool_model_specificity",
	"risk_governance",
	"domains",
	"custom_tags",
	"custom_tag_rationale",
	"summary",
	"evidence",
];

const parseTipFile = (fileName, markdown) => {
	const frontmatter = parseFrontmatter(markdown);
	const cleanMarkdown = stripFrontmatter(markdown);
	const lines = cleanMarkdown.replace(/\r\n/g, "\n").split("\n");
	const heading = lines.find((line) => line.startsWith("# ")) ?? "";
	const sourceLine = lines.find((line) => line.startsWith("Source: ")) ?? "";
	const date = fileName.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] ?? "";
	const title = normalizeLine(heading.replace(/^#\s+\d{4}-\d{2}-\d{2}\s+—\s+/, "").replace(/^#\s+/, ""));
	const source = normalizeLine(sourceLine.replace(/^Source:\s+/, ""));
	const bodyStartIndex = lines.findIndex((line, index) => index > 0 && line.startsWith("# "));
	const body = bodyStartIndex === -1
		? cleanMarkdown.trim()
		: lines.slice(bodyStartIndex).join("\n").trim();

	const tip = {
		id: fileName.replace(/\.md$/i, ""),
		date,
		month: date.slice(0, 7),
		title,
		source,
		markdown: body,
	};

	for (const key of ANALYSIS_KEYS) {
		if (key in frontmatter) {
			tip[key] = frontmatter[key];
		}
	}

	return tip;
};

const getMonthLabel = (month) => {
	const [year, monthNumber] = month.split("-");
	const date = new Date(Number(year), Number(monthNumber) - 1, 1);

	return new Intl.DateTimeFormat("en-US", {
		month: "long",
		year: "numeric",
	}).format(date);
};

const main = async () => {
	const options = parseArgs(process.argv.slice(2));
	const fileNames = (await fs.readdir(options.tipsDir))
		.filter((fileName) => /^\d{4}-\d{2}-\d{2}.*\.md$/i.test(fileName))
		.sort();
	const tips = [];

	for (const fileName of fileNames) {
		const filePath = path.join(options.tipsDir, fileName);
		const markdown = await fs.readFile(filePath, "utf8");
		tips.push(parseTipFile(fileName, markdown));
	}

	const monthCounts = tips.reduce((counts, tip) => {
		counts.set(tip.month, (counts.get(tip.month) ?? 0) + 1);

		return counts;
	}, new Map());
	const months = Array.from(monthCounts.entries())
		.map(([month, count]) => ({
			month,
			label: getMonthLabel(month),
			count,
		}))
		.sort((a, b) => b.month.localeCompare(a.month));
	const data = {
		generatedAt: new Date().toISOString(),
		totalTips: tips.length,
		months,
		tips,
	};

	await fs.mkdir(path.dirname(options.outputFile), { recursive: true });
	await fs.writeFile(options.outputFile, `${JSON.stringify(data, null, "\t")}\n`, "utf8");
	console.log(`wrote ${options.outputFile} with ${tips.length} tips across ${months.length} months`);

	const schemaContent = await fs.readFile(options.schemaFile, "utf8");
	await fs.writeFile(options.schemaOutputFile, schemaContent, "utf8");
	console.log(`copied ${options.schemaFile} to ${options.schemaOutputFile}`);
};

const printHelp = () => {
	console.log(`Usage: npm run build:data -- [options]

Options:
  --tips <dir>          Tips Markdown directory. Default: tips
  --out <file>          Output JSON file. Default: public/data/tips.json
  --schema <file>       Analysis schema JSON to copy. Default: prompts/tip-analysis-schema.json
  --schema-out <file>   Output path for schema copy. Default: public/data/analysis-schema.json
  --help                Show this help
`);
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
