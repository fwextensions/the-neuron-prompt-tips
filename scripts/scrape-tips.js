import * as cheerio from "cheerio";
import fs from "node:fs/promises";
import path from "node:path";
import TurndownService from "turndown";

const SITE_ORIGIN = "https://www.theneurondaily.com";
const MONTHS = new Map([
	["jan", 0],
	["feb", 1],
	["mar", 2],
	["apr", 3],
	["may", 4],
	["jun", 5],
	["jul", 6],
	["aug", 7],
	["sep", 8],
	["oct", 9],
	["nov", 10],
	["dec", 11],
]);

const DEFAULT_USER_AGENT = "Mozilla/5.0 (compatible; TheNeuronTipScraper/1.0; +https://www.theneurondaily.com/)";

const parseArgs = (argv) => {
	const options = {
		outDir: "tips",
		startPage: 1,
		endPage: undefined,
		maxPages: undefined,
		delayMs: 350,
		concurrency: 3,
		format: "markdown",
		dryRun: false,
		force: true,
		verbose: false,
		startDate: getDefaultStartDate(),
	};

	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		const next = argv[index + 1];

		if (arg === "--out") {
			options.outDir = requireValue(arg, next);
			index += 1;
		} else if (arg === "--start-date" || arg === "--since") {
			options.startDate = parseIsoDate(requireValue(arg, next));
			index += 1;
		} else if (arg === "--start-page") {
			options.startPage = parsePositiveInteger(requireValue(arg, next), arg);
			index += 1;
		} else if (arg === "--end-page") {
			options.endPage = parsePositiveInteger(requireValue(arg, next), arg);
			index += 1;
		} else if (arg === "--max-pages") {
			options.maxPages = parsePositiveInteger(requireValue(arg, next), arg);
			index += 1;
		} else if (arg === "--delay-ms") {
			options.delayMs = parseNonNegativeInteger(requireValue(arg, next), arg);
			index += 1;
		} else if (arg === "--concurrency") {
			options.concurrency = parsePositiveInteger(requireValue(arg, next), arg);
			index += 1;
		} else if (arg === "--format") {
			options.format = requireValue(arg, next);
			index += 1;
		} else if (arg === "--dry-run") {
			options.dryRun = true;
		} else if (arg === "--no-force") {
			options.force = false;
		} else if (arg === "--verbose") {
			options.verbose = true;
		} else if (arg === "--help" || arg === "-h") {
			printHelp();
			process.exit(0);
		} else {
			throw new Error(`Unknown argument: ${arg}`);
		}
	}

	if (!["markdown", "text"].includes(options.format)) {
		throw new Error("--format must be markdown or text");
	}

	if (options.endPage !== undefined && options.endPage < options.startPage) {
		throw new Error("--end-page must be greater than or equal to --start-page");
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
	const parsed = Number.parseInt(value, 10);

	if (!Number.isInteger(parsed) || parsed < 1) {
		throw new Error(`${arg} must be a positive integer`);
	}

	return parsed;
};

const parseNonNegativeInteger = (value, arg) => {
	const parsed = Number.parseInt(value, 10);

	if (!Number.isInteger(parsed) || parsed < 0) {
		throw new Error(`${arg} must be a non-negative integer`);
	}

	return parsed;
};

const getDefaultStartDate = () => {
	const date = new Date();
	date.setMonth(date.getMonth() - 18);
	date.setHours(0, 0, 0, 0);

	return date;
};

const parseIsoDate = (value) => {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

	if (!match) {
		throw new Error(`Invalid date: ${value}. Use YYYY-MM-DD.`);
	}

	const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

	if (Number.isNaN(date.getTime())) {
		throw new Error(`Invalid date: ${value}. Use YYYY-MM-DD.`);
	}

	return date;
};

const parseArchiveDate = (value) => {
	const match = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.?\s+(\d{1,2}),\s+(\d{4})\b/i.exec(value);

	if (!match) {
		return undefined;
	}

	const month = MONTHS.get(match[1].slice(0, 3).toLowerCase());
	const day = Number(match[2]);
	const year = Number(match[3]);

	if (month === undefined) {
		return undefined;
	}

	return new Date(year, month, day);
};

const toIsoDate = (date) => {
	const year = date.getFullYear();
	const month = `${date.getMonth() + 1}`.padStart(2, "0");
	const day = `${date.getDate()}`.padStart(2, "0");

	return `${year}-${month}-${day}`;
};

const normalizeText = (value) => value
	.replace(/\u00a0/g, " ")
	.replace(/[ \t]+\n/g, "\n")
	.replace(/\n{3,}/g, "\n\n")
	.replace(/[ \t]{2,}/g, " ")
	.trim();

const normalizeLine = (value) => value
	.replace(/\s+/g, " ")
	.trim();

const sleep = (ms) => new Promise((resolve) => {
	setTimeout(resolve, ms);
});

const fetchHtml = async (url) => {
	const response = await fetch(url, {
		headers: {
			"accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
			"user-agent": DEFAULT_USER_AGENT,
		},
	});

	if (!response.ok) {
		throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
	}

	return response.text();
};

const extractArchiveIssues = (html) => {
	const $ = cheerio.load(html);
	const issuesByUrl = new Map();

	$("a[href*='/p/']").each((_, element) => {
		const href = $(element).attr("href");
		const text = normalizeText($(element).text());

		if (!href || !text) {
			return;
		}

		const date = parseArchiveDate(text);

		if (!date) {
			return;
		}

		const url = new URL(href, SITE_ORIGIN);
		url.hash = "";
		const lines = text.split("\n").map(normalizeLine).filter(Boolean);
		const dateIndex = lines.findIndex((line) => parseArchiveDate(line));
		const title = lines
			.slice(dateIndex + 1)
			.find((line) => !/^\d+$/.test(line)) ?? url.pathname.split("/").pop();
		const excerpt = lines.slice(lines.indexOf(title) + 1).join(" ");
		const issue = {
			url: url.toString(),
			date,
			dateIso: toIsoDate(date),
			title: title.trim(),
			excerpt: excerpt.trim(),
		};

		if (!issuesByUrl.has(issue.url)) {
			issuesByUrl.set(issue.url, issue);
		}
	});

	return Array.from(issuesByUrl.values())
		.sort((a, b) => b.date.getTime() - a.date.getTime());
};

const isPodcastIssue = (issue) => {
	const haystack = `${issue.url} ${issue.title} ${issue.excerpt}`.toLowerCase();

	return /\bpodcast\b|\blisten now\b|\blisten to\b/.test(haystack);
};

const collectIssues = async (options) => {
	const issuesByUrl = new Map();
	let page = options.startPage;
	let pagesRead = 0;

	while (true) {
		if (options.endPage !== undefined && page > options.endPage) {
			break;
		}

		if (options.maxPages !== undefined && pagesRead >= options.maxPages) {
			break;
		}

		const archiveUrl = `${SITE_ORIGIN}/archive?page=${page}`;
		console.log(`archive page ${page}: ${archiveUrl}`);
		const html = await fetchHtml(archiveUrl);
		const pageIssues = extractArchiveIssues(html);

		if (pageIssues.length === 0) {
			console.log(`archive page ${page}: no issues found, stopping`);
			break;
		}

		for (const issue of pageIssues) {
			if (issue.date >= options.startDate && !isPodcastIssue(issue)) {
				issuesByUrl.set(issue.url, issue);
			}
		}

		const oldestDate = pageIssues.reduce((oldest, issue) => issue.date < oldest ? issue.date : oldest, pageIssues[0].date);
		pagesRead += 1;

		if (oldestDate < options.startDate) {
			break;
		}

		page += 1;
		await sleep(options.delayMs);
	}

	return Array.from(issuesByUrl.values())
		.sort((a, b) => a.date.getTime() - b.date.getTime());
};

const getHeadingText = ($, element) => {
	const heading = $(element).find("h1,h2,h3,h4,h5,h6").first();

	if (heading.length === 0) {
		return "";
	}

	return normalizeLine(heading.text());
};

const getComparableHeading = (text) => normalizeLine(text)
	.replace(/^[^a-z0-9]+/i, "")
	.replace(/\s+/g, " ");

const isTipHeading = (text) => {
	const heading = getComparableHeading(text);

	return /^(?:prompt\s+tips?|ai\s+tips?|ai\s+skills?)(?:\s+of\s+the\s+day|\s+for\s+the\s+day|\s+to\s+try)?(?:\s*[:.].*)?$/i.test(heading);
};
const isStopBlock = ($, element, hasCollectedContent) => {
	const text = normalizeLine($(element).text());
	const headingText = getHeadingText($, element);

	if (/did\s+(?:the\s+)?(?:prompt|tip).{0,80}\bwork\b/i.test(text)) {
		return true;
	}

	if (/login\s+or\s+subscribe\s+to\s+participate\s+in\s+polls/i.test(text)) {
		return true;
	}

	if (hasCollectedContent && headingText && !isTipHeading(headingText)) {
		return true;
	}

	return false;
};

const createTurndown = () => {
	const turndown = new TurndownService({
		headingStyle: "atx",
		bulletListMarker: "-",
		codeBlockStyle: "fenced",
		emDelimiter: "*",
		strongDelimiter: "**",
	});

	turndown.remove(["script", "style", "iframe", "noscript"]);

	return turndown;
};

const cleanMarkdown = (markdown) => markdown
	.replace(/\n{3,}/g, "\n\n")
	.replace(/[ \t]+\n/g, "\n")
	.trim();

const htmlToText = (html) => {
	const $ = cheerio.load(`<main>${html}</main>`);
	$("script,style,iframe,noscript").remove();

	return normalizeText($("main").text());
};

const extractTip = (html, options) => {
	const $ = cheerio.load(html);
	const contentBlocks = $("#content-blocks").first();

	if (contentBlocks.length === 0) {
		return undefined;
	}

	const children = contentBlocks.children().toArray();
	const startIndex = children.findIndex((child) => isTipHeading(getHeadingText($, child)));

	if (startIndex === -1) {
		return undefined;
	}

	const tipBlocks = [children[startIndex]];

	for (let index = startIndex + 1; index < children.length; index += 1) {
		const child = children[index];

		if (isStopBlock($, child, tipBlocks.length > 1)) {
			break;
		}

		const blockText = normalizeLine($(child).text());

		if (blockText) {
			tipBlocks.push(child);
		}
	}

	if (tipBlocks.length <= 1) {
		return undefined;
	}

	const sectionHtml = tipBlocks.map((block) => $.html(block)).join("\n");
	const content = options.format === "markdown"
		? cleanMarkdown(createTurndown().turndown(sectionHtml))
		: htmlToText(sectionHtml);

	if (!content) {
		return undefined;
	}

	return content;
};

const extractIssueTitle = (html, fallbackTitle) => {
	const $ = cheerio.load(html);
	const title = $("meta[property='og:title']").attr("content")
		|| $("title").first().text()
		|| fallbackTitle;

	return normalizeLine(title.replace(/\s*\|\s*The Neuron\s*$/i, ""));
};

const scrapeIssue = async (issue, options) => {
	const html = await fetchHtml(issue.url);
	const tip = extractTip(html, options);

	return {
		...issue,
		title: extractIssueTitle(html, issue.title),
		tip,
	};
};

const slugify = (value) => normalizeLine(value)
	.toLowerCase()
	.replace(/[^a-z0-9]+/g, "-")
	.replace(/^-+|-+$/g, "")
	.slice(0, 80) || "issue";

const assignOutputBasenames = (issues) => {
	const dateCounts = new Map();

	for (const issue of issues) {
		const count = dateCounts.get(issue.dateIso) ?? 0;
		dateCounts.set(issue.dateIso, count + 1);
		issue.outputBasename = count === 0
			? issue.dateIso
			: `${issue.dateIso}-${slugify(issue.title)}`;
	}
};

const getOutputPath = (issue, options) => {
	const extension = options.format === "markdown" ? "md" : "txt";

	return path.join(options.outDir, `${issue.outputBasename ?? issue.dateIso}.${extension}`);
};

const buildOutput = (issue, options) => {
	if (options.format === "text") {
		return normalizeText(`${issue.dateIso}\n${issue.title}\n${issue.url}\n\n${issue.tip}`) + "\n";
	}

	return cleanMarkdown(`# ${issue.dateIso} — ${issue.title}\n\nSource: ${issue.url}\n\n${issue.tip}`) + "\n";
};

const writeIssue = async (issue, options) => {
	const outputPath = getOutputPath(issue, options);
	const content = buildOutput(issue, options);

	if (options.dryRun) {
		console.log(`dry run: would write ${outputPath}`);
		return;
	}

	if (!options.force) {
		try {
			await fs.access(outputPath);
			console.log(`skip existing: ${outputPath}`);
			return;
		} catch (error) {
			if (error.code !== "ENOENT") {
				throw error;
			}
		}
	}

	await fs.mkdir(options.outDir, { recursive: true });
	await fs.writeFile(outputPath, content, "utf8");
	console.log(`wrote ${outputPath}`);
};

const runPool = async (items, concurrency, worker) => {
	const results = [];
	let nextIndex = 0;

	const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
		while (nextIndex < items.length) {
			const index = nextIndex;
			nextIndex += 1;
			results[index] = await worker(items[index], index);
		}
	});

	await Promise.all(runners);

	return results;
};

const printHelp = () => {
	console.log(`Usage: npm run scrape -- [options]

Options:
  --out <dir>             Output directory. Default: tips
  --since <YYYY-MM-DD>    Earliest issue date. Default: 18 months ago
  --start-page <number>   Archive page to start from. Default: 1
  --end-page <number>     Archive page to stop at
  --max-pages <number>    Maximum archive pages to scan
  --delay-ms <number>     Delay between archive page requests. Default: 350
  --concurrency <number>  Concurrent issue requests. Default: 3
  --format <format>       markdown or text. Default: markdown
  --dry-run               Print planned writes without creating files
  --no-force              Do not overwrite existing output files
  --verbose               Print skipped issue URLs
  --help                  Show this help
`);
};

const main = async () => {
	const options = parseArgs(process.argv.slice(2));
	console.log(`collecting issues since ${toIsoDate(options.startDate)}`);
	const issues = await collectIssues(options);
	console.log(`found ${issues.length} candidate issues`);

	const scrapedIssues = await runPool(issues, options.concurrency, async (issue) => {
		try {
			const scrapedIssue = await scrapeIssue(issue, options);

			if (!scrapedIssue.tip && options.verbose) {
				console.log(`no tip: ${issue.dateIso} ${issue.url}`);
			}

			return scrapedIssue;
		} catch (error) {
			console.error(`failed: ${issue.dateIso} ${issue.url}`);
			console.error(error);

			return {
				...issue,
				error,
			};
		}
	});
	const writableIssues = scrapedIssues.filter((issue) => issue.tip);
	assignOutputBasenames(writableIssues);

	for (const issue of writableIssues) {
		await writeIssue(issue, options);
	}

	const writtenCount = writableIssues.length;
	const failedCount = scrapedIssues.filter((issue) => issue.error).length;
	const skippedCount = scrapedIssues.length - writtenCount - failedCount;
	console.log(`done: ${writtenCount} written, ${skippedCount} without tips, ${failedCount} failed`);
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
