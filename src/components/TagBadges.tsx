import type { Tip } from "../types";
import { formatTagLabel } from "../lib/tagColors";

interface Props {
	tip: Tip;
}

export function TagBadges({ tip }: Props) {
	const hasTags = tip.problem_tags || tip.technique_tags || tip.artifact_type;

	if (!hasTags && !tip.summary) {
		return null;
	}

	const badges: { label: string; className: string; title?: string }[] = [];

	if (tip.problem_tags) {
		badges.push(...tip.problem_tags.map((tag) => ({
			label: formatTagLabel(tag),
			className: "bg-[#fff4e8] text-accent-dark",
		})));
	}
	if (tip.technique_tags) {
		badges.push(...tip.technique_tags.map((tag) => ({
			label: formatTagLabel(tag),
			className: "bg-[#e8f0ff] text-[#2a4d8f]",
		})));
	}
	if (tip.artifact_type) {
		badges.push({
			label: formatTagLabel(tip.artifact_type),
			className: "bg-[#e8ffe8] text-[#2a7a3a]",
		});
	}

	const scoreFields: { key: keyof Tip; label: string }[] = [
		{ key: "agency_level", label: "Agency" },
		{ key: "verification_level", label: "Verification" },
		{ key: "user_technical_proficiency", label: "Proficiency" },
		{ key: "execution_temporality", label: "Temporality" },
		{ key: "data_permeability", label: "Permeability" },
		{ key: "infrastructure_durability", label: "Durability" },
	];

	for (const { key, label } of scoreFields) {
		const value = tip[key];
		if (typeof value === "number") {
			badges.push({
				label: `${label}: ${value}`,
				className: "bg-[#f0e8ff] text-[#5a3d8f]",
			});
		}
	}

	if (tip.risk_governance) {
		badges.push({
			label: "Risk/Governance",
			className: "bg-[#ffe8e8] text-[#b33a3a]",
		});
	}

	if (Array.isArray(tip.custom_tags) && tip.custom_tags.length > 0) {
		badges.push(...tip.custom_tags.map((tag) => ({
			label: formatTagLabel(tag),
			className: "bg-[#fff8e0] text-[#8f6a00] border border-dashed border-[#c4a030]",
			title: tip.custom_tag_rationale,
		})));
	}

	return (
		<>
			{badges.length > 0 && (
				<div className="flex flex-wrap gap-1.5 mb-3">
					{badges.map((badge, i) => (
						<span
							key={i}
							className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tracking-tight whitespace-nowrap ${badge.className}`}
							title={badge.title}
						>
							{badge.label}
						</span>
					))}
				</div>
			)}
			{tip.summary && (
				<p className="m-0 mb-3 px-3.5 py-2.5 rounded-xl bg-[#faf6ef] text-muted text-sm italic">
					{tip.summary}
				</p>
			)}
		</>
	);
}
