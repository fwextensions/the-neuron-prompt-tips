export interface TagItem {
	id: string;
	description: string;
}

export interface TagGroup {
	name: string;
	title: string;
	instruction: string;
	items: TagItem[];
}

export interface ScaleLevel {
	name: string;
	description: string;
}

export interface Scale {
	key: string;
	title: string;
	subtitle: string;
	description: string;
	levels: ScaleLevel[];
}

export interface AnalysisSchema {
	tags: TagGroup[];
	scales: Scale[];
}

let cachedSchema: AnalysisSchema | null = null;

export const loadAnalysisSchema = async (): Promise<AnalysisSchema> => {
	if (cachedSchema) {
		return cachedSchema;
	}

	const response = await fetch("./data/analysis-schema.json");
	if (!response.ok) {
		throw new Error(`Failed to load analysis schema: ${response.status}`);
	}

	cachedSchema = (await response.json()) as AnalysisSchema;
	return cachedSchema;
};

export const getTagDescription = (schema: AnalysisSchema, groupName: string, tagId: string): string | undefined => {
	const group = schema.tags.find((g) => g.name === groupName);
	return group?.items.find((item) => item.id === tagId)?.description;
};

export const getScale = (schema: AnalysisSchema, key: string): Scale | undefined =>
	schema.scales.find((s) => s.key === key);

export const getScaleLevel = (schema: AnalysisSchema, key: string, value: number): ScaleLevel | undefined => {
	const scale = getScale(schema, key);
	return scale?.levels[value - 1];
};

export const getScaleLevelDescription = (schema: AnalysisSchema, key: string, value: number): string | undefined =>
	getScaleLevel(schema, key, value)?.description;
