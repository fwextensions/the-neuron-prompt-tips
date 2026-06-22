import { useEffect, useRef } from "react";
import * as Plot from "@observablehq/plot";
import type { PlotOptions } from "@observablehq/plot";

interface Props {
	options: PlotOptions;
	onRender?: (plot: HTMLElement | SVGElement) => void;
}

export function PlotFigure({ options, onRender }: Props) {
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const container = containerRef.current;
		if (!container) {
			return;
		}

		const plot = Plot.plot(options);
		container.append(plot);
		onRender?.(plot);

		return () => {
			plot.remove();
		};
	}, [options, onRender]);

	return <div ref={containerRef} />;
}
