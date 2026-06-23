import type { Tip } from "../types";
import { formatTagLabel } from "../lib/tagColors";

const SCALE_INFO: Record<string, { name: string; description: string }[]> = {
	agency_level: [
		{ name: "Vending Machine", description: "Passive generation. Single-turn prompt in, answer out." },
		{ name: "Collaborator", description: "Interactive assistance. AI asks clarifying questions or suggests options, but human drives." },
		{ name: "Delegated Planner", description: "Plan-and-pause. AI breaks a goal into steps, stops, and waits for human approval before executing." },
		{ name: "Task Agent", description: "Boundaried autonomy. AI loops, thinks, and executes multiple steps with tools until a definition-of-done is met." },
		{ name: "Autonomous System", description: "Unsupervised operation. AI responds to scheduled triggers or system events without human initiation." },
	],
	verification_level: [
		{ name: "Blind Trust", description: "Zero verification. Output accepted at face value." },
		{ name: "Vibe Check", description: "Subjective self-critique. \"Are you sure?\" or asking the model to find its own loopholes." },
		{ name: "Structured Evidence", description: "The receipt stage. Citations, AI work receipts, strict rubrics, or explicit unknown-flagging." },
		{ name: "Empirical / Cross-Validation", description: "External testing. Independent judge model, compiler/linter checks, or eval suite." },
		{ name: "Production Governance", description: "Infrastructure-level verification. Shadow mode, permission maps, or isolated VMs." },
	],
	user_technical_proficiency: [
		{ name: "Casual", description: "Plain text chatting. No special formatting." },
		{ name: "Novice", description: "Prompt structuring with markdown, XML tags, or formatting rules." },
		{ name: "Power User", description: "Native UI features for persistence — Custom GPTs, Claude Projects, NotebookLM. No code, but platform fluency required." },
		{ name: "Vibe Coder", description: "Visual automation or AI coding tools — n8n/Zapier, Cursor, or running terminal commands someone else wrote." },
		{ name: "Developer", description: "Custom eval suites, .md/.json manifest files, DSPy, or hosting local models via CLI." },
	],
	execution_temporality: [
		{ name: "Instant", description: "Single-turn. Answer in seconds." },
		{ name: "Iterative", description: "Multi-turn chat refinement in one sitting." },
		{ name: "Checkpointing", description: "Plan-and-pause loop. AI does work, builds a blueprint, stops for approval, then executes." },
		{ name: "Asynchronous", description: "Background tasks. AI spends 10–30 minutes on deep research, code tests, or data processing." },
		{ name: "Continuous", description: "Scheduled or 24/7 execution. Cron jobs, Slack monitoring, or self-improvement overnight." },
	],
	data_permeability: [
		{ name: "Zero Context", description: "Blank slate. AI relies entirely on pre-trained weights." },
		{ name: "Manual Injection", description: "User copy/pastes documents, transcripts, or emails into the chat." },
		{ name: "Read-Only Integration", description: "AI has active retrieval — web search, connected Google Drive, or codebase file fetching." },
		{ name: "Sandboxed Write Access", description: "AI takes actions in safe environments — drafting emails without sending, code to staging branches." },
		{ name: "Production Write Access", description: "Full agency — pushing code, sending emails, purchasing, or running live terminal commands." },
	],
	infrastructure_durability: [
		{ name: "Disposable", description: "Burner chat. Answer received, thread abandoned." },
		{ name: "Reusable Asset", description: "Saved prompt template, text-expander snippet, or copy-paste formula kept in notes." },
		{ name: "Stateful Workspace", description: "Living container — Claude Project or Gemini Notebook that accretes context over months." },
		{ name: "Governing Protocol", description: "Formalized rule document — CLAUDE.md, AGENTS.md, or strict system prompt governing a project." },
		{ name: "Self-Optimizing System", description: "Automated evaluation pipelines like DSPy that rewrite and optimize their own prompts." },
	],
};

interface Props {
	tip: Tip;
	onTagClick?: (tag: string) => void;
	activeTag?: string | null;
}

export function TagBadges({ tip, onTagClick, activeTag }: Props) {
	const hasTags = tip.problem_tags || tip.technique_tags || tip.artifact_type;

	if (!hasTags && !tip.summary) {
		return null;
	}

	const badges: { tag?: string; label: string; className: string; title?: string }[] = [];

	if (tip.problem_tags) {
		badges.push(...tip.problem_tags.map((tag) => ({
			tag,
			label: formatTagLabel(tag),
			className: "bg-[#fff4e8] text-accent-dark",
		})));
	}
	if (tip.technique_tags) {
		badges.push(...tip.technique_tags.map((tag) => ({
			tag,
			label: formatTagLabel(tag),
			className: "bg-[#e8f0ff] text-[#2a4d8f]",
		})));
	}
	if (tip.artifact_type) {
		badges.push({
			tag: tip.artifact_type,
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
			const scale = SCALE_INFO[key as string];
			const level = scale?.[value - 1];
			const title = level
				? `${label}: ${value} — ${level.name}. ${level.description}`
				: `${label}: ${value}`;
			badges.push({
				label: `${label}: ${value}`,
				className: "bg-[#f0e8ff] text-[#5a3d8f]",
				title,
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
			tag,
			label: formatTagLabel(tag),
			className: "bg-[#fff8e0] text-[#8f6a00] border border-dashed border-[#c4a030]",
			title: tip.custom_tag_rationale,
		})));
	}

	return (
		<>
			{badges.length > 0 && (
				<div className="flex flex-wrap gap-1.5 mb-3">
					{badges.map((badge, i) => {
						const isActive = badge.tag && activeTag === badge.tag;
						const clickable = badge.tag && onTagClick;
						const baseClass = `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tracking-tight whitespace-nowrap ${badge.className}`;
						const activeClass = isActive ? " ring-2 ring-accent ring-offset-1" : "";
						const hoverClass = clickable ? " cursor-pointer hover:brightness-95" : "";
						if (clickable) {
							return (
								<button
									key={i}
									type="button"
									className={`${baseClass}${activeClass}${hoverClass}`}
									title={badge.title ?? `Filter by ${badge.label}`}
									onClick={() => onTagClick!(badge.tag!)}
								>
									{badge.label}
								</button>
							);
						}
						return (
							<span
								key={i}
								className={`${baseClass}${activeClass}`}
								title={badge.title}
							>
								{badge.label}
							</span>
						);
					})}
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
