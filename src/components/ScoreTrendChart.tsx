import { useCallback, useEffect, useMemo, useState } from "react";
import * as Plot from "@observablehq/plot";
import type { PlotOptions } from "@observablehq/plot";
import type { Tip } from "../types";
import { SCORE_DIMENSIONS } from "../lib/tagColors";
import { getScale, loadAnalysisSchema, type AnalysisSchema } from "../lib/analysisSchema";
import { PlotFigure } from "./PlotFigure";

interface Props {
	tips: Tip[];
}

export function ScoreTrendChart({ tips }: Props) {
	const [schema, setSchema] = useState<AnalysisSchema | null>(null);

	useEffect(() => {
		loadAnalysisSchema().then(setSchema).catch(() => {});
	}, []);

	const colorToDesc = useMemo(() => {
		const map = new Map<string, string>();
		if (!schema) return map;
		for (const dim of SCORE_DIMENSIONS) {
			const scale = getScale(schema, dim.key);
			if (scale) {
				const levels = scale.levels
					.map((level, index) => `${index + 1}. ${level.name}: ${level.description}`)
					.join("\n");
				map.set(dim.color, `${scale.title} — ${scale.description}\n\n${levels}`);
			}
		}
		return map;
	}, [schema]);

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

	const handleRender = useCallback((plot: HTMLElement | SVGElement) => {
		const figure = plot as HTMLElement;
		const svgs = figure.querySelectorAll("svg");
		const svg = [...svgs].find((s) => s.getAttribute("width") === "680");
		if (!svg) return;

		const swatches = figure.querySelectorAll<HTMLElement>('[class*="swatch"]:not([class*="swatches"])');
		const lines = svg.querySelectorAll<SVGPathElement>('g[aria-label="line"] path');
		const dots = svg.querySelectorAll<SVGCircleElement>('g[aria-label="dot"] circle');

		const colorToSwatch = new Map<string, HTMLElement>();
		for (const swatch of swatches) {
			const color = swatch.querySelector("svg")?.getAttribute("fill");
			if (color) {
				colorToSwatch.set(color, swatch);
				swatch.style.cursor = "pointer";
				const desc = colorToDesc.get(color);
				if (desc) {
					swatch.title = desc;
				}

				swatch.addEventListener("mouseenter", () => {
					for (const line of lines) {
						const stroke = line.getAttribute("stroke");
						line.style.opacity = stroke === color ? "1" : "0.12";
					}
					for (const dot of dots) {
						const fill = dot.getAttribute("fill");
						dot.style.opacity = fill === color ? "1" : "0.12";
					}
				});

				swatch.addEventListener("mouseleave", () => {
					for (const line of lines) {
						line.style.opacity = "";
					}
					for (const dot of dots) {
						dot.style.opacity = "";
					}
				});
			}
		}
	}, [colorToDesc]);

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
			<PlotFigure options={options} onRender={handleRender} />
		</div>
	);
}
