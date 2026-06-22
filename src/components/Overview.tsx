import type { Tip } from "../types";
import { TagChart } from "./TagChart.tsx";
import { ScoreTrendChart } from "./ScoreTrendChart";
import { DistributionChart } from "./DistributionChart";

interface Props {
	tips: Tip[];
}

export function Overview({ tips }: Props) {
	return (
		<section className="mt-6 p-6 border border-line rounded-[28px] bg-panel/85 backdrop-blur-xl shadow-lg">
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
				<div className="p-[18px] border border-line rounded-[20px] bg-panel-strong">
					<h3 className="m-0 mb-3.5 text-base font-bold tracking-tight">Problem tags over time</h3>
					<div className="w-full overflow-x-auto">
						<TagChart tips={tips} tagField="problem_tags" />
					</div>
				</div>
				<div className="p-[18px] border border-line rounded-[20px] bg-panel-strong">
					<h3 className="m-0 mb-3.5 text-base font-bold tracking-tight">Technique tags over time</h3>
					<div className="w-full overflow-x-auto">
						<TagChart tips={tips} tagField="technique_tags" />
					</div>
				</div>
				<div className="flex flex-col gap-5">
					<div className="p-[18px] border border-line rounded-[20px] bg-panel-strong">
						<h3 className="m-0 mb-3.5 text-base font-bold tracking-tight">Artifact
							types over time</h3>
						<div className="w-full overflow-x-auto">
							<TagChart tips={tips} tagField="artifact_type" />
						</div>
					</div>
					<div className="p-[18px] border border-line rounded-[20px] bg-panel-strong">
						<h3 className="m-0 mb-3.5 text-base font-bold tracking-tight">Dimension
							trends</h3>
						<div className="w-full overflow-x-auto">
							<ScoreTrendChart tips={tips} />
						</div>
					</div>
				</div>
				<div className="p-[18px] border border-line rounded-[20px] bg-panel-strong">
					<h3 className="m-0 mb-3.5 text-base font-bold tracking-tight">Tag distribution</h3>
					<DistributionChart tips={tips} />
				</div>
			</div>
		</section>
	);
}
