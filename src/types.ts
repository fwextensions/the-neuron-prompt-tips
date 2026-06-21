export interface MonthData {
	month: string;
	label: string;
	count: number;
}

export interface Tip {
	id: string;
	date: string;
	month: string;
	title: string;
	source: string;
	markdown: string;
	problem_tags?: string[];
	technique_tags?: string[];
	artifact_type?: string;
	agency_level?: number;
	verification_level?: number;
	user_technical_proficiency?: number;
	execution_temporality?: number;
	data_permeability?: number;
	infrastructure_durability?: number;
	context_strategy?: string[];
	tool_model_specificity?: string[];
	risk_governance?: boolean;
	domains?: string[];
	custom_tags?: string[];
	custom_tag_rationale?: string;
	summary?: string;
	evidence?: string[];
}

export interface TipsData {
	generatedAt: string;
	totalTips: number;
	months: MonthData[];
	tips: Tip[];
}
