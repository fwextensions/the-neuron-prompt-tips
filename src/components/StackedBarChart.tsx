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

export function StackedBarChart({ tips, tagField }: Props) {
	const { data, allTags, colorDomain, colorRange } = useMemo(() => {
		const months = [...new Set(tips.map((t) => t.month))].sort();
		const allTags = [...new Set(tips.flatMap((t) => t[tagField] ?? []))].sort();

		const data: { month: string; tag: string; count: number }[] = [];
		for (const month of months) {
			const tipsInMonth = tips.filter((t) => t.month === month);
			for (const tag of allTags) {
				const count = tipsInMonth.filter((t) => (t[tagField] ?? []).includes(tag)).length;
				if (count > 0) {
					data.push({ month, tag, count });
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
		marginLeft: 50,
		marginBottom: 45,
		x: {
			type: "band",
			tickRotate: -40,
			tickSize: 0,
			label: null,
		},
		y: {
			label: "Tips",
			tickSize: 0,
		},
		color: {
			domain: colorDomain,
			range: colorRange,
			legend: true,
		},
		marks: [
			Plot.barY(data, {
				x: "month",
				y: "count",
				fill: "tag",
				title: (d) => `${formatTagLabel(d.tag)} — ${d.month}: ${d.count}`,
			}),
			Plot.ruleY([0]),
		],
	};

	return (
		<div className="plot-chart">
			<PlotFigure options={options} />
		</div>
	);
}
