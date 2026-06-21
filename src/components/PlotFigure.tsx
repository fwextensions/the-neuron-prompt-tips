import { useEffect, useRef } from "react";
import * as Plot from "@observablehq/plot";
import type { PlotOptions } from "@observablehq/plot";

interface Props {
	options: PlotOptions;
}

export function PlotFigure({ options }: Props) {
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const container = containerRef.current;
		if (!container) {
			return;
		}

		const plot = Plot.plot(options);
		container.append(plot);

		return () => {
			plot.remove();
		};
	}, [options]);

	return <div ref={containerRef} />;
}
