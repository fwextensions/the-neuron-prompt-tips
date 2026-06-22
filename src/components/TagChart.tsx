import { useMemo } from "react";
import * as Plot from "@observablehq/plot";
import type { PlotOptions } from "@observablehq/plot";
import type { Tip } from "../types";
import { getTagColor, formatTagLabel } from "../lib/tagColors";
import { PlotFigure } from "./PlotFigure";

interface Props {
	tips: Tip[];
	tagField: "problem_tags" | "technique_tags";
}

export function TagChart({ tips, tagField }: Props) {
	const { data, allTags, colorDomain, colorRange } = useMemo(() => {
		const months = [...new Set(tips.map((t) => t.month))].sort();
		const allTags = [...new Set(tips.flatMap((t) => t[tagField] ?? []))].sort();

		const monthTotals = new Map<string, number>();
		for (const month of months) {
			monthTotals.set(month, tips.filter((t) => t.month === month).length);
		}

		const data: { month: string; tag: string; count: number; proportion: number }[] = [];
		for (const month of months) {
			const tipsInMonth = tips.filter((t) => t.month === month);
			const total = monthTotals.get(month) ?? 1;
			for (const tag of allTags) {
				const count = tipsInMonth.filter((t) => (t[tagField] ?? []).includes(tag)).length;
				if (count > 0) {
					data.push({ month, tag, count, proportion: count / total });
				}
			}
		}

		return {
			data,
			allTags,
			colorDomain: allTags,
			colorRange: allTags.map(getTagColor),
		};
	}, [tips, tagField]);

	if (data.length === 0 || allTags.length === 0) {
		return <p className="py-13 text-center text-muted border border-dashed border-line rounded-[22px]">No data yet.</p>;
	}

	const options: PlotOptions = {
		width: 680,
		padding: 0,
		grid: true,
		marginTop: 45,
		marginLeft: 120,
		marginBottom: 45,
		style: "font-size: 12",
		x: {
			type: "band",
			axis: "top",
			tickRotate: -40,
			tickSize: 0,
			label: null,
			grid: false,
		},
		y: {
			label: null,
			tickSize: 0,
			grid: false,
		},
		color: {
			domain: colorDomain,
			range: colorRange,
			legend: false,
		},
		opacity: {
			domain: [0, 1],
			range: [0.08, 1],
		},
		marks: [
			Plot.cell(data, {
				x: "month",
				y: "tag",
				fill: "tag",
				fillOpacity: "proportion",
				inset: 1.5,
				title: (d) =>
					`${d.month}: ${formatTagLabel(d.tag)}: ${d.count} (${Math.round(d.proportion * 100)}%)`,
			}),
		],
	};

	return (
		<div className="plot-chart">
			<PlotFigure options={options} />
		</div>
	);
}
