import fs from "node:fs/promises";
import path from "node:path";
import { AutoModel, AutoTokenizer, Tensor } from "@huggingface/transformers";

const MODEL_ID = "minishlab/potion-base-8M";
const INPUT_FILE = "public/data/tips.json";
const OUTPUT_FILE = "public/data/tip-embeddings.json";

const buildDocumentText = (tip) => [
	tip.title,
	tip.summary,
	tip.problem_tags?.join(" "),
	tip.technique_tags?.join(" "),
	tip.domains?.join(" "),
	tip.custom_tags?.join(" "),
	tip.markdown,
].filter(Boolean).join("\n\n");

const createModelInputs = async (tokenizer, texts) => {
	const { input_ids } = await tokenizer(texts, {
		add_special_tokens: false,
		return_tensor: false,
	});
	const offsets = [0];
	const flattenedInputIds = [];

	for (const inputId of input_ids) {
		flattenedInputIds.push(...inputId);
		offsets.push(flattenedInputIds.length);
	}

	return {
		input_ids: new Tensor("int64", flattenedInputIds, [flattenedInputIds.length]),
		offsets: new Tensor("int64", offsets.slice(0, -1), [offsets.length - 1]),
	};
};

const getEmbeddings = async (model, tokenizer, texts) => {
	const inputs = await createModelInputs(tokenizer, texts);
	const { embeddings } = await model(inputs);
	return embeddings.tolist();
};

const main = async () => {
	const input = JSON.parse(await fs.readFile(INPUT_FILE, "utf8"));
	const tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID);
	const model = await AutoModel.from_pretrained(MODEL_ID, {
		config: { model_type: "bert" },
		dtype: "fp32",
	});
	const vectors = [];
	const batchSize = 32;

	for (let startIndex = 0; startIndex < input.tips.length; startIndex += batchSize) {
		const batch = input.tips.slice(startIndex, startIndex + batchSize);
		const embeddings = await getEmbeddings(model, tokenizer, batch.map(buildDocumentText));
		vectors.push(...batch.map((tip, index) => ({
			id: tip.id,
			vector: embeddings[index],
		})));
		console.log(`embedded ${Math.min(startIndex + batch.length, input.tips.length)}/${input.tips.length} tips`);
	}

	const output = {
		model: MODEL_ID,
		generatedAt: new Date().toISOString(),
		dimensions: vectors[0]?.vector.length ?? 0,
		vectors,
	};

	await fs.mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
	await fs.writeFile(OUTPUT_FILE, `${JSON.stringify(output)}\n`, "utf8");
	console.log(`wrote ${OUTPUT_FILE} with ${vectors.length} embeddings`);
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
