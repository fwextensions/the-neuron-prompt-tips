import { memo } from "react";
import type { Tip } from "../types";
import { TipCard } from "./TipCard";

interface Props {
	title: string;
	subtitle: string;
	tips: Tip[];
	showMonth?: boolean;
	onTagClick?: (tag: string) => void;
	activeTag?: string | null;
}

export const TipsPanel = memo(function TipsPanel({ title, subtitle, tips, showMonth, onTagClick, activeTag }: Props) {
	return (
		<section aria-live="polite" className="min-w-0 p-6 border border-line rounded-[28px] bg-panel/85 backdrop-blur-xl shadow-lg">
			<div className="sticky top-0 z-5 -m-6 p-6 mb-5 border-b border-line rounded-[28px_28px_0_0] bg-panel/90 backdrop-blur-xl">
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<p className="m-0 mb-2 text-accent-dark text-xs font-extrabold tracking-widest uppercase">
							{subtitle}
						</p>
						<h2 className="text-xl tracking-tight">{title}</h2>
					</div>
				</div>
			</div>
			{tips.length === 0 ? (
				<div className="py-13 px-5 border border-dashed border-line rounded-[22px] text-muted text-center">
					No tips match your search.
				</div>
			) : (
				<div className="grid gap-[18px] min-w-0">
					{tips.map((tip) => (
						<TipCard
							key={tip.id}
							tip={tip}
							showMonth={showMonth}
							onTagClick={onTagClick}
							activeTag={activeTag}
						/>
					))}
				</div>
			)}
		</section>
	);
});
