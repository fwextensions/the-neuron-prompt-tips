interface Props {
	totalTips: number;
	monthCount: number;
	analyzedCount: number;
}

export function Hero({ totalTips, monthCount, analyzedCount }: Props) {
	return (
		<header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 p-9 border border-line rounded-[28px] bg-panel/80 backdrop-blur-xl shadow-lg">
			<div>
				<p className="m-0 mb-2 text-accent-dark text-xs font-extrabold tracking-widest uppercase">
					The Neuron archive
				</p>
				<h1 className="m-0 leading-tight text-[clamp(2.75rem,8vw,6.5rem)] tracking-tight">
					Prompt Tips
				</h1>
				<p className="max-w-2xl mt-3 text-muted text-lg">
					Browse prompt tips and AI skills extracted from{" "}
					<a href="https://www.theneurondaily.com/" target="_blank" rel="noreferrer" className="text-accent-dark font-bold">
						The Neuron
					</a>
					.
				</p>
			</div>
			<div className="min-w-[190px] px-5 py-4 border border-line rounded-[20px] bg-panel-strong text-muted font-bold text-right">
				{totalTips} tips across {monthCount} months{analyzedCount > 0 && ` · ${analyzedCount} analyzed`}
			</div>
		</header>
	);
}
