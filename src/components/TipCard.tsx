import type { Tip } from "../types";
import { TagBadges } from "./TagBadges";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface Props {
	tip: Tip;
	showMonth?: boolean;
	onTagClick?: (tag: string) => void;
	activeTag?: string | null;
}

const formatDisplayDate = (dateValue: string) => {
	const [year, month, day] = dateValue.split("-").map(Number);
	const date = new Date(year, month - 1, day);
	return new Intl.DateTimeFormat("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	}).format(date);
};

const formatMonthLabel = (monthValue: string) => {
	const [year, month] = monthValue.split("-").map(Number);
	const date = new Date(year, month - 1, 1);
	return new Intl.DateTimeFormat("en-US", {
		month: "long",
		year: "numeric",
	}).format(date);
};

export function TipCard({ tip, showMonth, onTagClick, activeTag }: Props) {
	return (
		<article id={tip.id} className="min-w-0 overflow-hidden border border-line rounded-3xl bg-panel-strong p-[22px]">
			<div className="flex flex-col sm:flex-row sm:justify-between gap-4 mb-4">
				<div className="min-w-0">
					<div className="text-accent-dark font-black whitespace-nowrap">
						{formatDisplayDate(tip.date)}
						{showMonth && (
							<span className="text-muted font-bold ml-2">· {formatMonthLabel(tip.month)}</span>
						)}
					</div>
				</div>
				<a
					href={tip.source}
					target="_blank"
					rel="noreferrer"
					className="shrink-0 text-accent-dark font-extrabold no-underline hover:underline"
				>
					Source
				</a>
			</div>
			<TagBadges tip={tip} onTagClick={onTagClick} activeTag={activeTag} />
			<MarkdownRenderer content={tip.markdown} />
		</article>
	);
}
