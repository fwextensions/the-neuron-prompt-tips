import { useEffect, useMemo, useState } from "react";
import type { TipsData } from "./types";
import { Hero } from "./components/Hero";
import { Overview } from "./components/Overview";
import { MonthPanel } from "./components/MonthPanel";
import { TipsPanel } from "./components/TipsPanel";

export default function App() {
	const [data, setData] = useState<TipsData | null>(null);
	const [error, setError] = useState<string | null>(null);

	const [selectedMonth, setSelectedMonth] = useState<string>("");
	const [query, setQuery] = useState("");
	const [tab, setTab] = useState<"tips" | "trends">("tips");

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

	const analyzedTips = useMemo(
		() => (data?.tips ?? []).filter((tip) => tip.problem_tags),
		[data],
	);

	const selectedMonthData = useMemo(
		() => data?.months.find((m) => m.month === selectedMonth) ?? data?.months[0],
		[data, selectedMonth],
	);

	const visibleTips = useMemo(() => {
		if (!data) {
			return [];
		}
		const q = query.trim().toLowerCase();
		return data.tips
			.filter((tip) => tip.month === selectedMonth)
			.filter((tip) => {
				if (!q) {
					return true;
				}
				return `${tip.date} ${tip.title} ${tip.markdown}`.toLowerCase().includes(q);
			});
	}, [data, selectedMonth, query]);

	const handleSelectMonth = (month: string) => {
		setSelectedMonth(month);
		window.history.replaceState(undefined, "", `#${month}`);
	};

	useEffect(() => {
		const onHashChange = () => {
			const hashMonth = window.location.hash.replace(/^#/, "");
			if (data?.months.some((m) => m.month === hashMonth)) {
				setSelectedMonth(hashMonth);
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

	return (
		<div className="w-[min(1440px,calc(100%-32px))] mx-auto py-8">
			<Hero
				totalTips={data.totalTips}
				monthCount={data.months.length}
				analyzedCount={analyzedTips.length}
			/>
			<div className="flex gap-2 mt-6 mb-2">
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
			{tab === "trends" && analyzedTips.length > 0 && <Overview tips={analyzedTips} />}
			{tab === "tips" && (
				<main className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-6 mt-6">
					<MonthPanel
						months={data.months}
						selectedMonth={selectedMonth}
						onSelect={handleSelectMonth}
					/>
					<TipsPanel
						month={selectedMonthData}
						tips={visibleTips}
						query={query}
						onQueryChange={setQuery}
					/>
				</main>
			)}
		</div>
	);
}
