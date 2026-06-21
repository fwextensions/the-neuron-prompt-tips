import type { MonthData } from "../types";

interface Props {
	months: MonthData[];
	selectedMonth: string;
	onSelect: (month: string) => void;
}

export function MonthPanel({ months, selectedMonth, onSelect }: Props) {
	return (
		<aside
			aria-label="Months"
			className="lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-48px)] lg:overflow-auto p-[18px] border border-line rounded-[28px] bg-panel/85 backdrop-blur-xl shadow-lg"
		>
			<div className="flex items-center justify-between gap-4 mb-4">
				<h2 className="text-xl tracking-tight">Months</h2>
				<button
					type="button"
					onClick={() => onSelect(months[0].month)}
					className="border border-accent/30 rounded-full bg-[#fff4e8] text-accent-dark font-extrabold px-3.5 py-2"
				>
					Latest
				</button>
			</div>
			<nav className="grid gap-2">
				{months.map((month) => (
					<button
						key={month.month}
						type="button"
						onClick={() => onSelect(month.month)}
						className={`flex items-center justify-between w-full border rounded-2xl py-3 px-3.5 text-left transition-colors ${
							month.month === selectedMonth
								? "border-accent/30 bg-[#fff4e8] shadow-[inset_3px_0_0_#d96d2e]"
								: "border-transparent hover:border-accent/30 hover:bg-[#fff4e8]"
						}`}
					>
						<span className="font-extrabold">{month.label}</span>
						<span className="text-muted text-sm font-bold">{month.count}</span>
					</button>
				))}
			</nav>
		</aside>
	);
}
