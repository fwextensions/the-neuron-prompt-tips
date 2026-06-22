import fs from "node:fs/promises";
import path from "node:path";

const loadEnvFile = async (filePath) => {
	try {
		const content = await fs.readFile(filePath, "utf8");
		for (const line of content.replace(/\r\n/g, "\n").split("\n")) {
			const trimmed = line.trim();
			if (!trimmed || trimmed.startsWith("#")) {
				continue;
			}
			const equalsIndex = trimmed.indexOf("=");
			if (equalsIndex === -1) {
				continue;
			}
			const key = trimmed.slice(0, equalsIndex).trim();
			const value = trimmed.slice(equalsIndex + 1).trim().replace(/^["']|["']$/g, "");
			if (!(key in process.env)) {
				process.env[key] = value;
			}
		}
	} catch {
		// .env file is optional
	}
};

await loadEnvFile(path.join(process.cwd(), ".env"));

const DEFAULT_TIPS_DIR = "tips";
const DEFAULT_RUBRIC_FILE = "prompts/tip-analysis-rubric.md";
const DEFAULT_SCHEMA_FILE = "prompts/tip-analysis-schema.json";
const DEFAULT_SAMPLE_PER_MONTH = 4;
const DEFAULT_OPENAI_API_URL = process.env.OPENAI_API_URL
	?? (process.env.OPENAI_BASE_URL ? `${process.env.OPENAI_BASE_URL.replace(/\/$/, "")}/chat/completions` : "https://api.openai.com/v1/chat/completions");
const DEFAULT_GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_MODEL = process.env.AI_MODEL ?? process.env.OPENAI_MODEL ?? process.env.GEMINI_MODEL ?? "gpt-5.4-mini";

const isGeminiModel = (model) => model.toLowerCase().startsWith("gemini");
const detectProvider = (model, explicit) => {
	if (explicit) {
		return explicit;
	}
	return isGeminiModel(model) ? "gemini" : "openai";
};
const resolveApiUrl = (provider, apiUrl) => {
	if (apiUrl) {
		return apiUrl;
	}
	return provider === "gemini" ? DEFAULT_GEMINI_API_URL : DEFAULT_OPENAI_API_URL;
};
const resolveApiKeyEnv = (provider) => {
	if (provider === "gemini") {
		return process.env.GEMINI_API_KEY ? "GEMINI_API_KEY" : "GOOGLE_API_KEY";
	}
	return "OPENAI_API_KEY";
};

const loadSchema = async (filePath) => {
	const content = await fs.readFile(filePath, "utf8");
	return JSON.parse(content);
};

const buildTagSet = (schema, groupName) => {
	const group = schema.tags.find((g) => g.name === groupName);
	return new Set(group ? group.items.map((item) => item.id) : []);
};

const formatTagGroup = (group) => {
	const lines = [group.instruction, ""];
	for (const item of group.items) {
		lines.push(`- \`${item.id}\`: ${item.description}`);
	}
	return lines.join("\n");
};

const formatScale = (scale) => {
	const lines = [`\`${scale.key}\` (${scale.subtitle} — ${scale.description}):`, ""];
	scale.levels.forEach((level, index) => {
		lines.push(`- \`${index + 1}\` (${level.name}): ${level.description}`);
	});
	return lines.join("\n");
};

const fillRubricTemplate = (template, schema) => {
	let result = template;
	for (const group of schema.tags) {
		result = result.replaceAll(`{{tags:${group.name}}}`, formatTagGroup(group));
	}
	for (const scale of schema.scales) {
		result = result.replaceAll(`{{scales:${scale.key}}}`, formatScale(scale));
	}
	return result;
};

const parseArgs = (argv) => {
	const options = {
		tipsDir: DEFAULT_TIPS_DIR,
		rubricFile: DEFAULT_RUBRIC_FILE,
		schemaFile: DEFAULT_SCHEMA_FILE,
		samplePerMonth: DEFAULT_SAMPLE_PER_MONTH,
		months: undefined,
		model: DEFAULT_MODEL,
		provider: undefined,
		apiUrl: undefined,
		apiKeyEnv: undefined,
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
		} else if (arg === "--schema") {
			options.schemaFile = requireValue(arg, next);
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
		} else if (arg === "--provider") {
			options.provider = requireValue(arg, next);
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

		const selectedIndexes = Array.from({ length: samplePerMonth }, (_, index) => index * 2)
			.filter((idx) => idx < monthFileNames.length);

		return selectedIndexes.map((index) => monthFileNames[index]);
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

const ANALYSIS_KEYS = new Set([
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
]);

const isAnalysisKey = (line) => {
	const keyMatch = line.match(/^(analysis_)?([a-z_]+):/);
	if (!keyMatch) {
		return false;
	}
	return ANALYSIS_KEYS.has(keyMatch[2]);
};

const hasAnalysisFrontmatter = (content) => splitFrontmatter(content).frontmatter
	.split("\n")
	.some(isAnalysisKey);

const removeAnalysisFrontmatter = (frontmatter) => {
	const lines = frontmatter.split("\n");
	const keptLines = [];

	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index];

		if (isAnalysisKey(line)) {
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
	["problem_tags", analysis.problem_tags],
	["technique_tags", analysis.technique_tags],
	["artifact_type", analysis.artifact_type],
	["agency_level", analysis.agency_level],
	["verification_level", analysis.verification_level],
	["user_technical_proficiency", analysis.user_technical_proficiency],
	["execution_temporality", analysis.execution_temporality],
	["data_permeability", analysis.data_permeability],
	["infrastructure_durability", analysis.infrastructure_durability],
	["context_strategy", analysis.context_strategy],
	["tool_model_specificity", analysis.tool_model_specificity],
	["risk_governance", analysis.risk_governance],
	["domains", analysis.domains],
	["custom_tags", analysis.custom_tags],
	["custom_tag_rationale", analysis.custom_tag_rationale],
	["summary", analysis.summary],
	["evidence", analysis.evidence],
].map(serializeFrontmatterField).join("\n");

const upsertAnalysisFrontmatter = (content, analysis) => {
	const { frontmatter, markdown } = splitFrontmatter(content);
	const cleanedFrontmatter = removeAnalysisFrontmatter(frontmatter);
	const analysisFrontmatter = serializeAnalysisFrontmatter(analysis);
	const nextFrontmatter = [cleanedFrontmatter, analysisFrontmatter].filter(Boolean).join("\n");

	return `---\n${nextFrontmatter}\n---\n\n${markdown.trimStart()}`;
};

const buildUserPrompt = (fileName, markdown) => `Analyze this prompt tip.\n\nFile: ${fileName}\n\nTip markdown:\n<<<TIP\n${markdown.trim()}\nTIP>>>`;

const analyzeTip = async ({ provider, apiKey, apiUrl, model, rubric, fileName, markdown }) => {
	if (provider === "gemini") {
		return analyzeTipGemini({ apiKey, apiUrl, model, rubric, fileName, markdown });
	}

	return analyzeTipOpenAI({ apiKey, apiUrl, model, rubric, fileName, markdown });
};

const analyzeTipOpenAI = async ({ apiKey, apiUrl, model, rubric, fileName, markdown }) => {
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

const analyzeTipGemini = async ({ apiKey, apiUrl, model, rubric, fileName, markdown }) => {
	const url = `${apiUrl}/models/${model}:generateContent?key=${apiKey}`;
	const response = await fetch(url, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			systemInstruction: {
				parts: [{ text: rubric }],
			},
			contents: [
				{
					role: "user",
					parts: [{ text: buildUserPrompt(fileName, markdown) }],
				},
			],
			generationConfig: {
				temperature: 0,
				responseMimeType: "application/json",
			},
		}),
	});

	if (!response.ok) {
		throw new Error(`Analysis request failed for ${fileName}: ${response.status} ${await response.text()}`);
	}

	const payload = await response.json();
	const content = payload.candidates?.[0]?.content?.parts?.[0]?.text;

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

	if (!Number.isInteger(score) || score < 1 || score > 5) {
		throw new Error(`${fieldName} must be an integer from 1 to 5`);
	}

	return score;
};

const normalizeAnalysis = (rawAnalysis, schema) => {
	const problemTags = normalizeTags(rawAnalysis.problem_tags, buildTagSet(schema, "problem_tags"), "problem_tags");
	const techniqueTags = normalizeTags(rawAnalysis.technique_tags, buildTagSet(schema, "technique_tags"), "technique_tags");
	const artifactType = normalizeLabel(rawAnalysis.artifact_type);

	if (!buildTagSet(schema, "artifact_type").has(artifactType)) {
		throw new Error(`artifact_type is invalid: ${artifactType}`);
	}

	return {
		problem_tags: problemTags,
		technique_tags: techniqueTags,
		artifact_type: artifactType,
		agency_level: normalizeScore(rawAnalysis.agency_level, "agency_level"),
		verification_level: normalizeScore(rawAnalysis.verification_level, "verification_level"),
		user_technical_proficiency: normalizeScore(rawAnalysis.user_technical_proficiency, "user_technical_proficiency"),
		execution_temporality: normalizeScore(rawAnalysis.execution_temporality, "execution_temporality"),
		data_permeability: normalizeScore(rawAnalysis.data_permeability, "data_permeability"),
		infrastructure_durability: normalizeScore(rawAnalysis.infrastructure_durability, "infrastructure_durability"),
		context_strategy: normalizeLabels(rawAnalysis.context_strategy, "context_strategy"),
		tool_model_specificity: normalizeLabels(rawAnalysis.tool_model_specificity, "tool_model_specificity"),
		risk_governance: Boolean(rawAnalysis.risk_governance),
		domains: normalizeLabels(rawAnalysis.domains, "domains"),
		custom_tags: normalizeLabels(rawAnalysis.custom_tags, "custom_tags").slice(0, 2),
		custom_tag_rationale: normalizeString(rawAnalysis.custom_tag_rationale),
		summary: normalizeString(rawAnalysis.summary),
		evidence: Array.isArray(rawAnalysis.evidence) ? rawAnalysis.evidence.slice(0, 3).map(normalizeString).filter(Boolean) : [],
	};
};

const main = async () => {
	const options = parseArgs(process.argv.slice(2));
	const allFileNames = (await fs.readdir(options.tipsDir))
		.filter((fileName) => /^\d{4}-\d{2}-\d{2}.*\.md$/i.test(fileName))
		.filter((fileName) => !options.months || options.months.has(getTipMonth(fileName)))
		.sort();

	const unanalyzedFileNames = [];
	for (const fileName of allFileNames) {
		const content = await fs.readFile(path.join(options.tipsDir, fileName), "utf8");
		if (options.force || !hasAnalysisFrontmatter(content)) {
			unanalyzedFileNames.push(fileName);
		}
	}

	const selectedFileNames = selectMonthlySamples(unanalyzedFileNames, options.samplePerMonth)
		.slice(0, options.limit ?? undefined);

	const provider = detectProvider(options.model, options.provider);
	const apiUrl = resolveApiUrl(provider, options.apiUrl);
	const apiKeyEnv = options.apiKeyEnv ?? resolveApiKeyEnv(provider);
	const apiKey = process.env[apiKeyEnv];

	if (!apiKey) {
		throw new Error(`Missing API key. Set ${apiKeyEnv} or pass --api-key-env.`);
	}

	const rubricTemplate = await fs.readFile(options.rubricFile, "utf8");
	const schema = await loadSchema(options.schemaFile);
	const rubric = fillRubricTemplate(rubricTemplate, schema);

	if (options.dryRun) {
		console.log(`dry run: analyzing ${selectedFileNames.length} files via ${provider} (${options.model}) — no files will be written\n`);
	}

	for (const fileName of selectedFileNames) {
		const filePath = path.join(options.tipsDir, fileName);

		try {
			const content = await fs.readFile(filePath, "utf8");
			const { markdown } = splitFrontmatter(content);
			const rawAnalysis = await analyzeTip({
				provider,
				apiKey,
				apiUrl,
				model: options.model,
				rubric,
				fileName,
				markdown,
			});
			const analysis = normalizeAnalysis(rawAnalysis, schema);

			if (options.dryRun) {
				console.log(formatAnalysisForDisplay(filePath, analysis));
				continue;
			}

			const nextContent = upsertAnalysisFrontmatter(content, analysis);

			await fs.writeFile(filePath, nextContent, "utf8");
			console.log(`analyzed: ${filePath}`);
		} catch (error) {
			console.error(`error: ${filePath}: ${error.message}`);
		}
	}
};

const formatAnalysisForDisplay = (filePath, analysis) => {
	const lines = [
		`─`.repeat(72),
		`📄 ${filePath}`,
		`─`.repeat(72),
		`  problem_tags:        ${analysis.problem_tags.join(", ")}`,
		`  technique_tags:      ${analysis.technique_tags.join(", ")}`,
		`  artifact_type:       ${analysis.artifact_type}`,
		`  agency_level:           ${analysis.agency_level}`,
		`  verification_level:     ${analysis.verification_level}`,
		`  user_tech_proficiency:  ${analysis.user_technical_proficiency}`,
		`  execution_temporality:  ${analysis.execution_temporality}`,
		`  data_permeability:      ${analysis.data_permeability}`,
		`  infra_durability:       ${analysis.infrastructure_durability}`,
		`  risk_governance:        ${analysis.risk_governance}`,
		`  context_strategy:    ${analysis.context_strategy.join(", ") || "—"}`,
		`  tool_model_specific: ${analysis.tool_model_specificity.join(", ") || "—"}`,
		`  domains:             ${analysis.domains.join(", ") || "—"}`,
		`  custom_tags:         ${analysis.custom_tags.join(", ") || "—"}`,
		`  custom_rationale:    ${analysis.custom_tag_rationale || "—"}`,
		`  summary:             ${analysis.summary}`,
	];

	if (analysis.evidence.length > 0) {
		lines.push(`  evidence:`);
		for (const item of analysis.evidence) {
			lines.push(`    • ${item}`);
		}
	}

	lines.push("");
	return lines.join("\n");
};

const printHelp = () => {
	console.log(`Usage: npm run analyze:tips -- [options]

Options:
  --tips <dir>                 Tips Markdown directory. Default: tips
  --rubric <file>              Rubric prompt template file. Default: prompts/tip-analysis-rubric.md
  --schema <file>              Analysis schema JSON file. Default: prompts/tip-analysis-schema.json
  --sample-per-month <count>   Evenly sample this many files per month. Default: 4
  --months <months>            Comma-separated month filter, e.g. 2025-06,2026-06
  --model <model>              Chat model. Default: AI_MODEL, OPENAI_MODEL, GEMINI_MODEL, or gpt-5.4-mini
  --provider <provider>        API provider: openai or gemini. Auto-detected from model name
  --api-url <url>              API endpoint URL. Default: OPENAI_API_URL, OPENAI_BASE_URL, or provider default
  --api-key-env <name>         Environment variable containing API key. Default: OPENAI_API_KEY or GEMINI_API_KEY
  --limit <count>              Cap total files after monthly sampling
  --dry-run                    Analyze and print results without writing to files
  --force                      Re-analyze files that already have analysis frontmatter
  --help                       Show this help
`);
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
