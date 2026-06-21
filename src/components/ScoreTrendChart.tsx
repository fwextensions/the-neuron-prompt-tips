import { useMemo } from "react";
import * as Plot from "@observablehq/plot";
import type { PlotOptions } from "@observablehq/plot";
import type { Tip } from "../types";
import { SCORE_DIMENSIONS } from "../lib/tagColors";
import { PlotFigure } from "./PlotFigure";

interface Props {
	tips: Tip[];
}

export function ScoreTrendChart({ tips }: Props) {
	const { data, hasData } = useMemo(() => {
		const months = [...new Set(tips.map((t) => t.month))].sort();

		const data: { month: string; dimension: string; value: number }[] = [];
		for (const dim of SCORE_DIMENSIONS) {
			for (const month of months) {
				const tipsInMonth = tips.filter((t) => t.month === month && typeof t[dim.key] === "number");
				if (tipsInMonth.length > 0) {
					const avg = tipsInMonth.reduce((sum, t) => sum + (t[dim.key] as number), 0) / tipsInMonth.length;
					data.push({ month, dimension: dim.label, value: avg });
				}
			}
		}

		return { data, hasData: data.length > 0 };
	}, [tips]);

	if (!hasData) {
		return <p className="py-13 text-center text-muted border border-dashed border-line rounded-[22px]">No data yet.</p>;
	}

	const options: PlotOptions = {
		width: 680,
		height: 280,
		marginLeft: 45,
		marginBottom: 45,
		x: {
			type: "point",
			tickRotate: -40,
			tickSize: 0,
			label: null,
		},
		y: {
			domain: [1, 5],
			label: "Score",
			tickSize: 0,
		},
		color: {
			domain: SCORE_DIMENSIONS.map((d) => d.label),
			range: SCORE_DIMENSIONS.map((d) => d.color),
			legend: true,
		},
		marks: [
			Plot.ruleY([1, 2, 3, 4, 5], { stroke: "#eadfce", strokeWidth: 0.5 }),
			Plot.line(data, {
				x: "month",
				y: "value",
				stroke: "dimension",
				strokeWidth: 1.5,
				curve: "monotone-x",
			}),
			Plot.dot(data, {
				x: "month",
				y: "value",
				stroke: "dimension",
				fill: "dimension",
				r: 3,
				title: (d) => `${d.dimension} ${d.month}: ${d.value.toFixed(1)}`,
			}),
		],
	};

	return (
		<div className="plot-chart">
			<PlotFigure options={options} />
		</div>
	);
}
