import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Tip, TipsData } from "./types";
import { Hero } from "./components/Hero";
import { Overview } from "./components/Overview";
import { MonthPanel } from "./components/MonthPanel";
import { TipsPanel } from "./components/TipsPanel";
import { formatTagLabel } from "./lib/tagColors";

const tipHasTag = (tip: Tip, tag: string): boolean => {
	const fields = [
		tip.problem_tags,
		tip.technique_tags,
		tip.custom_tags,
		tip.context_strategy,
		tip.tool_model_specificity,
		tip.domains,
	];
	for (const field of fields) {
		if (Array.isArray(field) && field.includes(tag)) {
			return true;
		}
	}
	if (tip.artifact_type === tag) {
		return true;
	}
	return false;
};

export default function App() {
	const [data, setData] = useState<TipsData | null>(null);
	const [error, setError] = useState<string | null>(null);

	const [selectedMonth, setSelectedMonth] = useState<string>("");
	const [query, setQuery] = useState("");
	const [debouncedQuery, setDebouncedQuery] = useState("");
	const [tab, setTab] = useState<"tips" | "trends">("tips");
	const [searchAllMonths, setSearchAllMonths] = useState(false);
	const [activeTag, setActiveTag] = useState<string | null>(null);
	const [semanticScores, setSemanticScores] = useState<Map<string, number> | null>(null);
	const [semanticSearchStatus, setSemanticSearchStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
	const semanticWorkerRef = useRef<Worker | null>(null);
	const semanticIndexRef = useRef<{ vectors: Array<{ id: string; vector: number[] }> } | null>(null);
	const semanticRequestIdRef = useRef(0);

	useEffect(() => {
		fetch("./data/tips.json")
			.then((res) => {
				if (!res.ok) {
					throw new Error(`Failed to load tips data: ${res.status}`);
				}
				return res.json();
			})
			.then((d: TipsData) => {
				setData(d);
				const hashMonth = window.location.hash.replace(/^#/, "");
				setSelectedMonth(
					d.months.some((m) => m.month === hashMonth) ? hashMonth : (d.months[0]?.month ?? ""),
				);
			})
			.catch((err) => setError(err.message));
	}, []);

	useEffect(() => {
		const timer = setTimeout(() => setDebouncedQuery(query), 500);
		return () => clearTimeout(timer);
	}, [query]);

	useEffect(() => {
		const trimmedQuery = debouncedQuery.trim();

		if (!trimmedQuery) {
			setSemanticScores(null);
			setSemanticSearchStatus("idle");
			return;
		}

		const requestId = semanticRequestIdRef.current + 1;
		semanticRequestIdRef.current = requestId;
		setSemanticSearchStatus("loading");

		const loadSemanticSearch = async () => {
			if (!semanticIndexRef.current) {
				const response = await fetch("./data/tip-embeddings.json");
				if (!response.ok) {
					throw new Error(`Failed to load semantic index: ${response.status}`);
				}
				semanticIndexRef.current = await response.json();
			}

			if (!semanticWorkerRef.current) {
				semanticWorkerRef.current = new Worker(
					new URL("./lib/semanticSearch.worker.ts", import.meta.url),
					{ type: "module" },
				);
			}

			// Absolute URL of the onnxruntime-web runtime dir served from public/ort/.
			// document.baseURI keeps this correct under a GitHub Pages project subpath.
			const wasmDir = new URL(`${import.meta.env.BASE_URL}ort/`, document.baseURI).href;

			const worker = semanticWorkerRef.current;
			worker.onmessage = (event: MessageEvent<{ type: string; requestId?: number; scores?: Array<{ id: string; score: number }> }>) => {
				if (event.data.requestId !== undefined && event.data.requestId !== requestId) return;
				if (requestId !== semanticRequestIdRef.current) return;
				if (event.data.type === "loading") {
					setSemanticSearchStatus("loading");
					return;
				}
				if (event.data.type === "results") {
					setSemanticScores(new Map(event.data.scores?.map(({ id, score }) => [id, score])));
					setSemanticSearchStatus("ready");
					return;
				}
				setSemanticSearchStatus("error");
			};
			worker.postMessage({ type: "search", requestId, query: trimmedQuery, index: semanticIndexRef.current, wasmDir });
		};

		loadSemanticSearch().catch(() => {
			if (requestId === semanticRequestIdRef.current) setSemanticSearchStatus("error");
		});
	}, [debouncedQuery]);

	useEffect(() => () => semanticWorkerRef.current?.terminate(), []);

	const analyzedTips = useMemo(
		() => (data?.tips ?? []).filter((tip) => tip.problem_tags),
		[data],
	);

	const selectedMonthData = useMemo(
		() => data?.months.find((m) => m.month === selectedMonth) ?? data?.months[0],
		[data, selectedMonth],
	);

	const isAllMonths = searchAllMonths || activeTag !== null || semanticScores !== null || semanticSearchStatus === "error";

	const visibleTips = useMemo(() => {
		if (!data) return [];
		const q = debouncedQuery.trim().toLowerCase();
		const getTextScore = (tip: Tip) => {
			if (!q) return 0;
			const searchableText = [tip.date, tip.title, tip.summary, tip.markdown, tip.problem_tags?.join(" "), tip.technique_tags?.join(" "), tip.domains?.join(" "), tip.custom_tags?.join(" ")]
				.filter(Boolean)
				.join(" ")
				.toLowerCase();
			return searchableText.includes(q) ? 0.15 : 0;
		};
		return data.tips
			.filter((tip) => (isAllMonths ? true : tip.month === selectedMonth))
			.filter((tip) => (activeTag ? tipHasTag(tip, activeTag) : true))
			.filter((tip) => !q || !semanticScores || semanticScores.has(tip.id) || getTextScore(tip) > 0)
			.sort((first, second) => {
				if (q && semanticScores) {
					const firstScore = (semanticScores.get(first.id) ?? 0) + getTextScore(first);
					const secondScore = (semanticScores.get(second.id) ?? 0) + getTextScore(second);
					return secondScore - firstScore;
				}
				return second.date.localeCompare(first.date);
			});
	}, [data, selectedMonth, debouncedQuery, isAllMonths, activeTag, semanticScores]);

	const handleSelectMonth = (month: string) => {
		setSelectedMonth(month);
		setSearchAllMonths(false);
		setActiveTag(null);
		window.history.replaceState(undefined, "", `#${month}`);
	};

	const handleTagClick = useCallback((tag: string) => {
		setActiveTag((prev) => (prev === tag ? null : tag));
		setTab("tips");
		window.scrollTo({ top: 0, behavior: "smooth" });
	}, []);

	const handleClearTag = () => {
		setActiveTag(null);
	};

	useEffect(() => {
		const onHashChange = () => {
			const hashMonth = window.location.hash.replace(/^#/, "");
			if (data?.months.some((m) => m.month === hashMonth)) {
				setSelectedMonth(hashMonth);
				setSearchAllMonths(false);
				setActiveTag(null);
			}
		};
		window.addEventListener("hashchange", onHashChange);
		return () => window.removeEventListener("hashchange", onHashChange);
	}, [data]);

	if (error) {
		return (
			<div className="w-[min(1440px,calc(100%-32px))] mx-auto py-8">
				<div className="p-13 border border-dashed border-line rounded-[22px] text-muted text-center">
					Could not load tips. Run <code className="font-mono">npm run build:data</code> first.
				</div>
			</div>
		);
	}

	if (!data || !selectedMonthData) {
		return (
			<div className="w-[min(1440px,calc(100%-32px))] mx-auto py-8">
				<div className="p-9 border border-line rounded-[28px] bg-panel/80 backdrop-blur-xl shadow-lg text-muted font-bold">
					Loading tips…
				</div>
			</div>
		);
	}

	const panelTitle = activeTag
		? `Tagged: ${formatTagLabel(activeTag)}`
		: isAllMonths
			? "All months"
			: selectedMonthData.label;
	const panelSubtitle = `${visibleTips.length} tip${visibleTips.length === 1 ? "" : "s"}`;

	return (
		<div className="w-[min(1440px,calc(100%-32px))] mx-auto py-8">
			<Hero
				totalTips={data.totalTips}
				monthCount={data.months.length}
				analyzedCount={analyzedTips.length}
			/>
			<div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-6 mb-2">
				<div className="flex gap-2">
					<button
						type="button"
						onClick={() => setTab("tips")}
						className={`px-5 py-2 rounded-full text-sm font-bold border border-line shadow-lg transition-colors ${
							tab === "tips"
								? "bg-accent text-white"
								: "bg-panel/85 backdrop-blur-xl text-muted hover:text-ink"
						}`}
					>
						Tips
					</button>
					<button
						type="button"
						onClick={() => setTab("trends")}
						className={`px-5 py-2 rounded-full text-sm font-bold border border-line shadow-lg transition-colors ${
							tab === "trends"
								? "bg-accent text-white"
								: "bg-panel/85 backdrop-blur-xl text-muted hover:text-ink"
						}`}
					>
						Trends
					</button>
				</div>
				{tab === "tips" && (
					<div className="flex flex-1 items-center gap-3 min-w-0">
						<input
							type="search"
							placeholder="Search by topic or describe a problem…"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							className="flex-1 min-w-0 border border-line rounded-full bg-panel-strong text-ink px-4 py-2 text-sm outline-none focus:border-accent focus:shadow-[0_0_0_3px_rgba(217,109,46,0.14)]"
						/>
						{query.trim() && (
							<span className="shrink-0 text-xs font-bold text-muted" role="status">
								{semanticSearchStatus === "loading" && "Preparing semantic search…"}
								{semanticSearchStatus === "ready" && "Semantic search"}
								{semanticSearchStatus === "error" && "Text search only"}
							</span>
						)}
						<button
							type="button"
							onClick={() => setSearchAllMonths((v) => !v)}
							className={`shrink-0 px-4 py-2 rounded-full text-sm font-bold border border-line transition-colors ${
								searchAllMonths
									? "bg-accent text-white"
									: "bg-panel/85 backdrop-blur-xl text-muted hover:text-ink"
							}`}
						>
							All months
						</button>
						{activeTag && (
							<button
								type="button"
								onClick={handleClearTag}
								className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-bold bg-[#fff4e8] text-accent-dark border border-accent/30"
							>
								{formatTagLabel(activeTag)}
								<span className="text-base leading-none">×</span>
							</button>
						)}
					</div>
				)}
			</div>
			{tab === "trends" && analyzedTips.length > 0 && <Overview tips={analyzedTips} />}
			{tab === "tips" && (
				<main className={`grid grid-cols-1 gap-6 mt-6 ${isAllMonths ? "" : "lg:grid-cols-[320px_minmax(0,1fr)]"}`}>
					{!isAllMonths && (
						<MonthPanel
							months={data.months}
							selectedMonth={selectedMonth}
							onSelect={handleSelectMonth}
						/>
					)}
					<TipsPanel
						title={panelTitle}
						subtitle={panelSubtitle}
						tips={visibleTips}
						onTagClick={handleTagClick}
						activeTag={activeTag}
					/>
				</main>
			)}
		</div>
	);
}
