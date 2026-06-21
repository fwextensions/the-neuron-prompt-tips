const TAG_COLORS: Record<string, string> = {
	output_quality: "#d96d2e",
	bias_truthfulness: "#b33a3a",
	context_acquisition: "#2a7a3a",
	workflow_reliability: "#4a6da8",
	agent_delegation: "#7a4a8f",
	cost_management: "#8f7a2a",
	risk_governance: "#a83a5a",
	domain_tool_use: "#2a8f8f",
	learning_tutoring: "#8f5a2a",
	research_synthesis: "#5a8f3a",
	creative_production: "#c46a8f",
	coding_software: "#3a5a8f",
	prompt_wording: "#d96d2e",
	prompt_structure: "#4a6da8",
	role_prompting: "#7a4a8f",
	interaction_loop: "#8f7a2a",
	eval_test_harness: "#a83a5a",
	tool_routing: "#2a8f8f",
	model_routing: "#5a8f3a",
	governance_layer: "#b33a3a",
	context_engineering: "#2a7a3a",
	multimodal_context: "#c46a8f",
	memory_knowledge_base: "#3a5a8f",
	human_review: "#8f5a2a",
};

export const getTagColor = (tag: string): string => TAG_COLORS[tag] ?? "#999";

export const formatTagLabel = (tag: string): string => tag.replace(/_/g, " ");

export const SCORE_DIMENSIONS = [
	{ key: "agency_level", label: "Agency", color: "#d96d2e" },
	{ key: "verification_level", label: "Verification", color: "#4a6da8" },
	{ key: "user_technical_proficiency", label: "User Proficiency", color: "#7a4a8f" },
	{ key: "execution_temporality", label: "Execution Time", color: "#2a7a3a" },
	{ key: "data_permeability", label: "Data Access", color: "#a83a5a" },
	{ key: "infrastructure_durability", label: "Infra Lifespan", color: "#8f7a2a" },
] as const;
