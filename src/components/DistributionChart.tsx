import { useMemo } from "react";
import type { Tip } from "../types";
import { getTagColor, formatTagLabel } from "../lib/tagColors";

interface Props {
	tips: Tip[];
}

export function DistributionChart({ tips }: Props) {
	const { problemCounts, techniqueCounts } = useMemo(() => {
		const countTags = (tagField: "problem_tags" | "technique_tags") => {
			const counts = new Map<string, number>();
			for (const tag of tips.flatMap((t) => t[tagField] ?? [])) {
				counts.set(tag, (counts.get(tag) ?? 0) + 1);
			}
			return counts;
		};
		return {
			problemCounts: countTags("problem_tags"),
			techniqueCounts: countTags("technique_tags"),
		};
	}, [tips]);

	const renderBarList = (counts: Map<string, number>, label: string) => {
		const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
		const max = Math.max(...sorted.map(([, c]) => c), 1);

		return (
			<div className="mb-4">
				<p className="m-0 mb-2 text-[0.82rem] font-extrabold text-muted uppercase tracking-wider">
					{label}
				</p>
				{sorted.map(([tag, count]) => (
					<div key={tag} className="flex items-center gap-2 mb-1">
						<span
							className="shrink-0 w-[110px] text-xs text-muted text-right overflow-hidden text-ellipsis whitespace-nowrap"
						>
							{formatTagLabel(tag)}
						</span>
						<div className="flex-1 h-3.5 bg-[#f0ebe2] rounded-lg overflow-hidden">
							<div
								className="h-full rounded-lg"
								style={{
									width: `${(count / max) * 100}%`,
									background: getTagColor(tag),
								}}
							/>
						</div>
						<span className="shrink-0 w-6 text-xs font-bold text-muted">{count}</span>
					</div>
				))}
			</div>
		);
	};

	return (
		<div>
			{renderBarList(problemCounts, "Problems")}
			{renderBarList(techniqueCounts, "Techniques")}
		</div>
	);
}
