import { useMemo } from "react";
import * as Plot from "@observablehq/plot";
import type { PlotOptions } from "@observablehq/plot";
import type { Tip } from "../types";
import { getTagColor, formatTagLabel } from "../lib/tagColors";
import { PlotFigure } from "./PlotFigure";

interface Props {
	tips: Tip[];
}

export function DistributionChart({ tips }: Props) {
	const { problemData, techniqueData, problemOptions, techniqueOptions } = useMemo(() => {
		const countTags = (tagField: "problem_tags" | "technique_tags") => {
			const counts = new Map<string, number>();
			for (const tag of tips.flatMap((t) => t[tagField] ?? [])) {
				counts.set(tag, (counts.get(tag) ?? 0) + 1);
			}
			return [...counts.entries()].sort((a, b) => b[1] - a[1]);
		};

		const toData = (entries: [string, number][]) =>
			entries.map(([tag, count]) => ({ tag, label: formatTagLabel(tag), count }));

		const problemData = toData(countTags("problem_tags"));
		const techniqueData = toData(countTags("technique_tags"));

		const makeOptions = (data: { tag: string; label: string; count: number }[]): PlotOptions => ({
			width: 680,
			height: Math.max(120, data.length * 26 + 30),
			marginLeft: 130,
			marginBottom: 30,
			x: {
				label: "Count",
				tickSize: 0,
			},
			y: {
				label: null,
				tickSize: 0,
				tickFormat: () => "",
			},
			color: {
				domain: data.map((d) => d.tag),
				range: data.map((d) => getTagColor(d.tag)),
			},
			marks: [
				Plot.barX(data, {
					x: "count",
					y: "label",
					fill: "tag",
					sort: { y: "data", reverse: true },
					title: (d) => `${d.label}: ${d.count}`,
				}),
				Plot.text(data, {
					x: "count",
					y: "label",
					text: "count",
					dx: 8,
					textAnchor: "start",
					fill: "#766d60",
					fontSize: 11,
				}),
			],
		});

		return {
			problemData,
			techniqueData,
			problemOptions: makeOptions(problemData),
			techniqueOptions: makeOptions(techniqueData),
		};
	}, [tips]);

	if (problemData.length === 0 && techniqueData.length === 0) {
		return <p className="py-13 text-center text-muted border border-dashed border-line rounded-[22px]">No data yet.</p>;
	}

	return (
		<div className="plot-chart space-y-4">
			<div>
				<p className="m-0 mb-1 text-[0.82rem] font-extrabold text-muted uppercase tracking-wider">Problems</p>
				<PlotFigure options={problemOptions} />
			</div>
			<div>
				<p className="m-0 mb-1 text-[0.82rem] font-extrabold text-muted uppercase tracking-wider">Techniques</p>
				<PlotFigure options={techniqueOptions} />
			</div>
		</div>
	);
}
