import { useMemo } from "react";
import type { Tip } from "../types";
import { getTagColor, formatTagLabel } from "../lib/tagColors";

interface Props {
	tips: Tip[];
	tagField: "problem_tags" | "technique_tags";
}

export function StackedBarChart({ tips, tagField }: Props) {
	const { months, allTags, maxCount } = useMemo(() => {
		const months = [...new Set(tips.map((t) => t.month))].sort();
		const allTags = [...new Set(tips.flatMap((t) => t[tagField] ?? []))].sort();
		const monthCounts = months.map((month) => tips.filter((t) => t.month === month).length);
		const maxCount = Math.max(...monthCounts, 1);
		return { months, allTags, maxCount };
	}, [tips, tagField]);

	if (months.length === 0 || allTags.length === 0) {
		return <p className="py-13 text-center text-muted border border-dashed border-line rounded-[22px]">No data yet.</p>;
	}

	const barHeight = 28;
	const barGap = 4;
	const labelWidth = 90;
	const chartWidth = Math.max(400, months.length * 50);
	const totalHeight = allTags.length * (barHeight + barGap) + 30;
	const barAreaWidth = chartWidth - labelWidth - 20;

	return (
		<div>
			<svg viewBox={`0 0 ${chartWidth} ${totalHeight}`} className="w-full h-auto">
				{months.map((month, monthIndex) => {
					const x = labelWidth + (monthIndex / Math.max(months.length - 1, 1)) * barAreaWidth;
					return (
						<text key={month} x={x} y={14} textAnchor="middle" fontSize={9} fill="#766d60">
							{month}
						</text>
					);
				})}
				{allTags.map((tag, tagIndex) => {
					const y = 20 + tagIndex * (barHeight + barGap);
					return (
						<g key={tag}>
							<text
								x={labelWidth - 6}
								y={y + barHeight / 2 + 3}
								textAnchor="end"
								fontSize={9}
								fill="#766d60"
							>
								{formatTagLabel(tag)}
							</text>
							{months.map((month, monthIndex) => {
								const tipsInMonth = tips.filter((t) => t.month === month);
								const count = tipsInMonth.filter((t) => (t[tagField] ?? []).includes(tag)).length;
								if (count === 0) {
									return null;
								}
								const barW = (count / maxCount) * (barAreaWidth / months.length) * 0.8;
								const x = labelWidth + (monthIndex / Math.max(months.length - 1, 1)) * barAreaWidth - barW / 2;
								return (
									<rect
										key={month}
										x={x}
										y={y}
										width={barW}
										height={barHeight - 2}
										rx={3}
										fill={getTagColor(tag)}
										opacity={0.85}
									>
										<title>{`${formatTagLabel(tag)} — ${month}: ${count}`}</title>
									</rect>
								);
							})}
						</g>
					);
				})}
			</svg>
			<div className="flex flex-wrap gap-x-3.5 gap-y-1.5 mt-3">
				{allTags.map((tag) => (
					<span key={tag} className="flex items-center gap-1.5 text-xs text-muted">
						<span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: getTagColor(tag) }} />
						{formatTagLabel(tag)}
					</span>
				))}
			</div>
		</div>
	);
}
