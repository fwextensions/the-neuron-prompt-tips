import fs from "node:fs/promises";
import path from "node:path";

const DEFAULT_TIPS_DIR = "tips";
const DEFAULT_RUBRIC_FILE = "prompts/tip-analysis-rubric.md";
const DEFAULT_SAMPLE_PER_MONTH = 4;
const DEFAULT_API_URL = process.env.OPENAI_API_URL
	?? (process.env.OPENAI_BASE_URL ? `${process.env.OPENAI_BASE_URL.replace(/\/$/, "")}/chat/completions` : "https://api.openai.com/v1/chat/completions");
const DEFAULT_MODEL = process.env.AI_MODEL ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini";

const PROBLEM_TAGS = new Set([
	"output_quality",
	"bias_truthfulness",
	"context_acquisition",
	"workflow_reliability",
	"agent_delegation",
	"cost_management",
	"risk_governance",
	"domain_tool_use",
	"learning_tutoring",
	"research_synthesis",
	"creative_production",
	"coding_software",
]);
const TECHNIQUE_TAGS = new Set([
	"prompt_wording",
	"prompt_structure",
	"role_prompting",
	"interaction_loop",
	"eval_test_harness",
	"tool_routing",
	"model_routing",
	"governance_layer",
	"context_engineering",
	"multimodal_context",
	"memory_knowledge_base",
	"human_review",
]);
const ARTIFACT_TYPES = new Set([
	"one_shot_prompt",
	"prompt_template",
	"conversation_pattern",
	"workflow",
	"agent_goal",
	"eval_harness",
	"governance_process",
	"tool_tutorial",
	"conceptual_advice",
]);

const parseArgs = (argv) => {
	const options = {
		tipsDir: DEFAULT_TIPS_DIR,
		rubricFile: DEFAULT_RUBRIC_FILE,
		samplePerMonth: DEFAULT_SAMPLE_PER_MONTH,
		months: undefined,
		model: DEFAULT_MODEL,
		apiUrl: DEFAULT_API_URL,
		apiKeyEnv: "OPENAI_API_KEY",
		dryRun: false,
		force: false,
		limit: undefined,
	};

	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		const next = argv[index + 1];

		if (arg === "--tips") {
			options.tipsDir = requireValue(arg, next);
			index += 1;
		} else if (arg === "--rubric") {
			options.rubricFile = requireValue(arg, next);
			index += 1;
		} else if (arg === "--sample-per-month") {
			options.samplePerMonth = parsePositiveInteger(requireValue(arg, next), arg);
			index += 1;
		} else if (arg === "--months") {
			options.months = new Set(requireValue(arg, next).split(",").map((month) => month.trim()).filter(Boolean));
			index += 1;
		} else if (arg === "--model") {
			options.model = requireValue(arg, next);
			index += 1;
		} else if (arg === "--api-url") {
			options.apiUrl = requireValue(arg, next);
			index += 1;
		} else if (arg === "--api-key-env") {
			options.apiKeyEnv = requireValue(arg, next);
			index += 1;
		} else if (arg === "--limit") {
			options.limit = parsePositiveInteger(requireValue(arg, next), arg);
			index += 1;
		} else if (arg === "--dry-run") {
			options.dryRun = true;
		} else if (arg === "--force") {
			options.force = true;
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

const parsePositiveInteger = (value, arg) => {
	const number = Number(value);

	if (!Number.isInteger(number) || number < 1) {
		throw new Error(`${arg} must be a positive integer`);
	}

	return number;
};

const getTipDate = (fileName) => fileName.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] ?? "";

const getTipMonth = (fileName) => getTipDate(fileName).slice(0, 7);

const selectMonthlySamples = (fileNames, samplePerMonth) => {
	const groups = fileNames.reduce((grouped, fileName) => {
		const month = getTipMonth(fileName);

		if (!grouped.has(month)) {
			grouped.set(month, []);
		}

		grouped.get(month).push(fileName);
		return grouped;
	}, new Map());

	return Array.from(groups.entries()).flatMap(([, monthFileNames]) => {
		if (monthFileNames.length <= samplePerMonth) {
			return monthFileNames;
		}

		if (samplePerMonth === 1) {
			return [monthFileNames[Math.floor(monthFileNames.length / 2)]];
		}

		const selectedIndexes = new Set(Array.from({ length: samplePerMonth }, (_, index) => Math.round(index * (monthFileNames.length - 1) / (samplePerMonth - 1))));
		return Array.from(selectedIndexes).map((index) => monthFileNames[index]);
	});
};

const splitFrontmatter = (content) => {
	const normalized = content.replace(/\r\n/g, "\n");

	if (!normalized.startsWith("---\n")) {
		return {
			frontmatter: "",
			markdown: normalized,
		};
	}

	const endIndex = normalized.indexOf("\n---\n", 4);

	if (endIndex === -1) {
		return {
			frontmatter: "",
			markdown: normalized,
		};
	}

	return {
		frontmatter: normalized.slice(4, endIndex),
		markdown: normalized.slice(endIndex + 5).replace(/^\n+/, ""),
	};
};

const hasAnalysisFrontmatter = (content) => splitFrontmatter(content).frontmatter
	.split("\n")
	.some((line) => line.startsWith("analysis_"));

const removeAnalysisFrontmatter = (frontmatter) => {
	const lines = frontmatter.split("\n");
	const keptLines = [];

	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index];

		if (line.startsWith("analysis_")) {
			while (index + 1 < lines.length && lines[index + 1].startsWith("  - ")) {
				index += 1;
			}
		} else {
			keptLines.push(line);
		}
	}

	return keptLines.join("\n").trim();
};

const serializeScalar = (value) => {
	if (typeof value === "number" || typeof value === "boolean") {
		return String(value);
	}

	return JSON.stringify(String(value));
};

const serializeFrontmatterField = ([key, value]) => {
	if (Array.isArray(value)) {
		if (value.length === 0) {
			return `${key}: []`;
		}

		return `${key}:\n${value.map((item) => `  - ${serializeScalar(item)}`).join("\n")}`;
	}

	return `${key}: ${serializeScalar(value)}`;
};

const serializeAnalysisFrontmatter = (analysis) => [
	["analysis_schema_version", 1],
	["analysis_analyzed_at", new Date().toISOString()],
	["analysis_model", analysis.model],
	["analysis_primary_problem", analysis.primary_problem],
	["analysis_problem_tags", analysis.problem_tags],
	["analysis_primary_technique", analysis.primary_technique],
	["analysis_technique_tags", analysis.technique_tags],
	["analysis_artifact_type", analysis.artifact_type],
	["analysis_agency_level", analysis.agency_level],
	["analysis_verification_level", analysis.verification_level],
	["analysis_context_strategy", analysis.context_strategy],
	["analysis_tool_model_specificity", analysis.tool_model_specificity],
	["analysis_risk_governance", analysis.risk_governance],
	["analysis_domains", analysis.domains],
	["analysis_summary", analysis.summary],
	["analysis_evidence", analysis.evidence],
].map(serializeFrontmatterField).join("\n");

const upsertAnalysisFrontmatter = (content, analysis) => {
	const { frontmatter, markdown } = splitFrontmatter(content);
	const cleanedFrontmatter = removeAnalysisFrontmatter(frontmatter);
	const analysisFrontmatter = serializeAnalysisFrontmatter(analysis);
	const nextFrontmatter = [cleanedFrontmatter, analysisFrontmatter].filter(Boolean).join("\n");

	return `---\n${nextFrontmatter}\n---\n\n${markdown.trimStart()}`;
};

const buildUserPrompt = (fileName, markdown) => `Analyze this prompt tip.\n\nFile: ${fileName}\n\nTip markdown:\n<<<TIP\n${markdown.trim()}\nTIP>>>`;

const analyzeTip = async ({ apiKey, apiUrl, model, rubric, fileName, markdown }) => {
	const response = await fetch(apiUrl, {
		method: "POST",
		headers: {
			"Authorization": `Bearer ${apiKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			model,
			temperature: 0,
			response_format: {
				type: "json_object",
			},
			messages: [
				{
					role: "system",
					content: rubric,
				},
				{
					role: "user",
					content: buildUserPrompt(fileName, markdown),
				},
			],
		}),
	});

	if (!response.ok) {
		throw new Error(`Analysis request failed for ${fileName}: ${response.status} ${await response.text()}`);
	}

	const payload = await response.json();
	const content = payload.choices?.[0]?.message?.content;

	if (!content) {
		throw new Error(`Analysis response did not include content for ${fileName}`);
	}

	return parseJsonContent(content);
};

const parseJsonContent = (content) => {
	try {
		return JSON.parse(content);
	} catch {
		const startIndex = content.indexOf("{");
		const endIndex = content.lastIndexOf("}");

		if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
			throw new Error("Analysis response was not valid JSON");
		}

		return JSON.parse(content.slice(startIndex, endIndex + 1));
	}
};

const normalizeLabel = (value) => String(value ?? "")
	.toLowerCase()
	.replace(/[^a-z0-9]+/g, "_")
	.replace(/^_+|_+$/g, "");

const normalizeString = (value) => String(value ?? "")
	.replace(/\s+/g, " ")
	.trim();

const normalizeTags = (values, allowedTags, fieldName) => {
	if (!Array.isArray(values)) {
		throw new Error(`${fieldName} must be an array`);
	}

	const tags = Array.from(new Set(values.map(normalizeLabel).filter(Boolean)));
	const invalidTags = tags.filter((tag) => !allowedTags.has(tag));

	if (invalidTags.length > 0) {
		throw new Error(`${fieldName} has invalid tags: ${invalidTags.join(", ")}`);
	}

	if (tags.length === 0) {
		throw new Error(`${fieldName} must include at least one tag`);
	}

	return tags;
};

const normalizeLabels = (values, fieldName) => {
	if (!Array.isArray(values)) {
		throw new Error(`${fieldName} must be an array`);
	}

	return Array.from(new Set(values.map(normalizeLabel).filter(Boolean)));
};

const normalizeScore = (value, fieldName) => {
	const score = Number(value);

	if (!Number.isInteger(score) || score < 0 || score > 4) {
		throw new Error(`${fieldName} must be an integer from 0 to 4`);
	}

	return score;
};

const normalizeAnalysis = (rawAnalysis, model) => {
	const problemTags = normalizeTags(rawAnalysis.problem_tags, PROBLEM_TAGS, "problem_tags");
	const techniqueTags = normalizeTags(rawAnalysis.technique_tags, TECHNIQUE_TAGS, "technique_tags");
	const primaryProblem = normalizeLabel(rawAnalysis.primary_problem);
	const primaryTechnique = normalizeLabel(rawAnalysis.primary_technique);
	const artifactType = normalizeLabel(rawAnalysis.artifact_type);

	if (!problemTags.includes(primaryProblem)) {
		throw new Error("primary_problem must be included in problem_tags");
	}

	if (!techniqueTags.includes(primaryTechnique)) {
		throw new Error("primary_technique must be included in technique_tags");
	}

	if (!ARTIFACT_TYPES.has(artifactType)) {
		throw new Error(`artifact_type is invalid: ${artifactType}`);
	}

	return {
		model,
		primary_problem: primaryProblem,
		problem_tags: problemTags,
		primary_technique: primaryTechnique,
		technique_tags: techniqueTags,
		artifact_type: artifactType,
		agency_level: normalizeScore(rawAnalysis.agency_level, "agency_level"),
		verification_level: normalizeScore(rawAnalysis.verification_level, "verification_level"),
		context_strategy: normalizeLabels(rawAnalysis.context_strategy, "context_strategy"),
		tool_model_specificity: normalizeLabels(rawAnalysis.tool_model_specificity, "tool_model_specificity"),
		risk_governance: Boolean(rawAnalysis.risk_governance),
		domains: normalizeLabels(rawAnalysis.domains, "domains"),
		summary: normalizeString(rawAnalysis.summary),
		evidence: Array.isArray(rawAnalysis.evidence) ? rawAnalysis.evidence.slice(0, 3).map(normalizeString).filter(Boolean) : [],
	};
};

const main = async () => {
	const options = parseArgs(process.argv.slice(2));
	const fileNames = (await fs.readdir(options.tipsDir))
		.filter((fileName) => /^\d{4}-\d{2}-\d{2}.*\.md$/i.test(fileName))
		.filter((fileName) => !options.months || options.months.has(getTipMonth(fileName)))
		.sort();
	const selectedFileNames = selectMonthlySamples(fileNames, options.samplePerMonth)
		.slice(0, options.limit ?? undefined);

	if (options.dryRun) {
		console.log(`dry run: selected ${selectedFileNames.length} files`);
		for (const fileName of selectedFileNames) {
			console.log(path.join(options.tipsDir, fileName));
		}
		return;
	}

	const apiKey = process.env[options.apiKeyEnv];

	if (!apiKey) {
		throw new Error(`Missing API key. Set ${options.apiKeyEnv}, pass --api-key-env, or run --dry-run.`);
	}

	const rubric = await fs.readFile(options.rubricFile, "utf8");

	for (const fileName of selectedFileNames) {
		const filePath = path.join(options.tipsDir, fileName);
		const content = await fs.readFile(filePath, "utf8");

		if (!options.force && hasAnalysisFrontmatter(content)) {
			console.log(`skip analyzed: ${filePath}`);
			continue;
		}

		const { markdown } = splitFrontmatter(content);
		const rawAnalysis = await analyzeTip({
			apiKey,
			apiUrl: options.apiUrl,
			model: options.model,
			rubric,
			fileName,
			markdown,
		});
		const analysis = normalizeAnalysis(rawAnalysis, options.model);
		const nextContent = upsertAnalysisFrontmatter(content, analysis);

		await fs.writeFile(filePath, nextContent, "utf8");
		console.log(`analyzed: ${filePath}`);
	}
};

const printHelp = () => {
	console.log(`Usage: npm run analyze:tips -- [options]

Options:
  --tips <dir>                 Tips Markdown directory. Default: tips
  --rubric <file>              Rubric prompt file. Default: prompts/tip-analysis-rubric.md
  --sample-per-month <count>   Evenly sample this many files per month. Default: 4
  --months <months>            Comma-separated month filter, e.g. 2025-06,2026-06
  --model <model>              Chat model. Default: AI_MODEL, OPENAI_MODEL, or gpt-4o-mini
  --api-url <url>              Chat completions endpoint. Default: OPENAI_API_URL, OPENAI_BASE_URL, or OpenAI
  --api-key-env <name>         Environment variable containing API key. Default: OPENAI_API_KEY
  --limit <count>              Cap total files after monthly sampling
  --dry-run                    Print selected files without calling the API or writing files
  --force                      Re-analyze files that already have analysis frontmatter
  --help                       Show this help
`);
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
