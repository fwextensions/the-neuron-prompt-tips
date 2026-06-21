import { useMemo } from "react";
import type { Tip } from "../types";
import { SCORE_DIMENSIONS } from "../lib/tagColors";

interface Props {
	tips: Tip[];
}

export function ScoreTrendChart({ tips }: Props) {
	const { months, dimensionData } = useMemo(() => {
		const months = [...new Set(tips.map((t) => t.month))].sort();
		const dimensionData = SCORE_DIMENSIONS.map((dim) => ({
			...dim,
			data: months.map((month) => {
				const tipsInMonth = tips.filter((t) => t.month === month && typeof t[dim.key] === "number");
				return tipsInMonth.length > 0
					? tipsInMonth.reduce((sum, t) => sum + (t[dim.key] as number), 0) / tipsInMonth.length
					: null;
			}),
		}));
		return { months, dimensionData };
	}, [tips]);

	if (months.length === 0) {
		return <p className="py-13 text-center text-muted border border-dashed border-line rounded-[22px]">No data yet.</p>;
	}

	const width = Math.max(400, months.length * 50);
	const height = 240;
	const padding = { top: 20, right: 20, bottom: 30, left: 40 };
	const plotW = width - padding.left - padding.right;
	const plotH = height - padding.top - padding.bottom;

	const xScale = (i: number) => padding.left + (i / Math.max(months.length - 1, 1)) * plotW;
	const yScale = (val: number) => padding.top + plotH - ((val - 1) / 4) * plotH;

	const buildPath = (data: (number | null)[]) => {
		const points = data
			.map((val, i) => (val === null ? null : `${xScale(i)},${yScale(val)}`))
			.filter(Boolean);
		return points.length > 0 ? `M ${points.join(" L ")}` : "";
	};

	return (
		<div>
			<svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
				{Array.from({ length: 5 }, (_, i) => i + 1).map((level) => {
					const y = yScale(level);
					return (
						<g key={level}>
							<line
								x1={padding.left}
								y1={y}
								x2={width - padding.right}
								y2={y}
								stroke="#eadfce"
								strokeWidth={1}
								{...(level === 3 ? { strokeDasharray: "4 3" } : {})}
							/>
							<text x={padding.left - 6} y={y + 3} textAnchor="end" fontSize={9} fill="#766d60">
								{level}
							</text>
						</g>
					);
				})}
				{months.map((month, i) => (
					<text key={month} x={xScale(i)} y={height - 8} textAnchor="middle" fontSize={9} fill="#766d60">
						{month}
					</text>
				))}
				{dimensionData.map((dim) => (
					<g key={dim.key}>
						<path d={buildPath(dim.data)} fill="none" stroke={dim.color} strokeWidth={1.5} opacity={0.85} />
						{dim.data.map((val, i) =>
							val !== null ? (
								<circle key={i} cx={xScale(i)} cy={yScale(val)} r={2.5} fill={dim.color}>
									<title>{`${dim.label} ${months[i]}: ${val.toFixed(1)}`}</title>
								</circle>
							) : null,
						)}
					</g>
				))}
			</svg>
			<div className="flex flex-wrap gap-x-3.5 gap-y-1.5 mt-3">
				{SCORE_DIMENSIONS.map((dim) => (
					<span key={dim.key} className="flex items-center gap-1.5 text-xs text-muted">
						<span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: dim.color }} />
						{dim.label}
					</span>
				))}
			</div>
		</div>
	);
}
