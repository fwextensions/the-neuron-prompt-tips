import type { MonthData, Tip } from "../types";
import { TipCard } from "./TipCard";

interface Props {
	month: MonthData;
	tips: Tip[];
	query: string;
	onQueryChange: (value: string) => void;
}

export function TipsPanel({ month, tips, query, onQueryChange }: Props) {
	const metaText = query.trim()
		? `${tips.length} of ${month.count} tips`
		: `${month.count} tip${month.count === 1 ? "" : "s"}`;

	return (
		<section aria-live="polite" className="min-w-0 p-6 border border-line rounded-[28px] bg-panel/85 backdrop-blur-xl shadow-lg">
			<div className="sticky top-0 z-5 -m-6 p-6 mb-5 border-b border-line rounded-[28px_28px_0_0] bg-panel/90 backdrop-blur-xl">
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<p className="m-0 mb-2 text-accent-dark text-xs font-extrabold tracking-widest uppercase">
							{metaText}
						</p>
						<h2 className="text-xl tracking-tight">{month.label}</h2>
					</div>
					<label className="grid gap-1.5 min-w-0 sm:min-w-[300px] text-muted text-xs font-extrabold tracking-wider uppercase">
						<span>Search</span>
						<input
							type="search"
							placeholder="Filter this month"
							value={query}
							onChange={(e) => onQueryChange(e.target.value)}
							className="w-full border border-line rounded-full bg-panel-strong text-ink px-3.5 py-2.5 outline-none normal-case tracking-normal font-normal focus:border-accent focus:shadow-[0_0_0_3px_rgba(217,109,46,0.14)]"
						/>
					</label>
				</div>
			</div>
			{tips.length === 0 ? (
				<div className="py-13 px-5 border border-dashed border-line rounded-[22px] text-muted text-center">
					No tips match your search for {month.label}.
				</div>
			) : (
				<div className="grid gap-[18px] min-w-0">
					{tips.map((tip) => (
						<TipCard key={tip.id} tip={tip} />
					))}
				</div>
			)}
		</section>
	);
}
