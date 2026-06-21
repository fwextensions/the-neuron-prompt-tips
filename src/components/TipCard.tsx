import type { Tip } from "../types";
import { TagBadges } from "./TagBadges";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface Props {
	tip: Tip;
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

export function TipCard({ tip }: Props) {
	return (
		<article id={tip.id} className="min-w-0 overflow-hidden border border-line rounded-3xl bg-panel-strong p-[22px]">
			<div className="flex flex-col sm:flex-row sm:justify-between gap-4 mb-4">
				<div className="min-w-0">
					<div className="text-accent-dark font-black whitespace-nowrap">
						{formatDisplayDate(tip.date)}
					</div>
					<h3 className="text-xl tracking-tight overflow-wrap-anywhere">{tip.title}</h3>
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
			<TagBadges tip={tip} />
			<MarkdownRenderer content={tip.markdown} />
		</article>
	);
}
