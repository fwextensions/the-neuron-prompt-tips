import { AutoModel, AutoTokenizer, Tensor, env } from "@huggingface/transformers";

const MODEL_ID = "minishlab/potion-base-8M";

interface SemanticIndex {
	vectors: Array<{
		id: string;
		vector: number[];
	}>;
}

interface SearchMessage {
	type: "search";
	requestId: number;
	query: string;
	index: SemanticIndex;
	// Absolute URL of the directory holding the onnxruntime-web runtime files
	// (ort-wasm-simd-threaded.asyncify.{mjs,wasm}). Computed on the main thread
	// so it stays correct in dev, in the built site, and under a GitHub Pages
	// subpath. Must be applied before the model loads.
	wasmDir: string;
}

const dotProduct = (first: number[], second: number[]) => first.reduce(
	(total, value, index) => total + value * (second[index] ?? 0),
	0,
);

const createModelInputs = async (tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>, texts: string[]) => {
	const { input_ids } = await tokenizer(texts, {
		add_special_tokens: false,
		return_tensor: false,
	});
	const offsets = [0];
	const flattenedInputIds: number[] = [];

	for (const inputId of input_ids as number[][]) {
		flattenedInputIds.push(...inputId);
		offsets.push(flattenedInputIds.length);
	}

	return {
		input_ids: new Tensor("int64", flattenedInputIds, [flattenedInputIds.length]),
		offsets: new Tensor("int64", offsets.slice(0, -1), [offsets.length - 1]),
	};
};

let latestRequestId = 0;

// Loading the model eagerly would initialize the onnx wasm backend before we
// know where its runtime files are served from, so defer it until the first
// search message tells us the wasm directory.
let modelPromise: ReturnType<typeof loadModel> | null = null;

const loadModel = (wasmDir: string) => {
	if (env.backends?.onnx?.wasm) {
		env.backends.onnx.wasm.wasmPaths = wasmDir;
	}
	return Promise.all([
		AutoTokenizer.from_pretrained(MODEL_ID),
		AutoModel.from_pretrained(MODEL_ID, {
			config: { model_type: "bert" } as never,
			dtype: "fp32",
		}),
	]);
};

self.addEventListener("message", async (event: MessageEvent<SearchMessage>) => {
	const { requestId, query, index, wasmDir } = event.data;
	latestRequestId = requestId;

	try {
		self.postMessage({ type: "loading" });
		if (!modelPromise) modelPromise = loadModel(wasmDir);
		const [tokenizer, model] = await modelPromise;
		if (requestId !== latestRequestId) return;
		const inputs = await createModelInputs(tokenizer, [query]);
		const { embeddings } = await model(inputs);
		if (requestId !== latestRequestId) return;
		const queryVector = embeddings.tolist()[0] as number[];
		const MIN_SCORE = 0.2;
		const scores = index.vectors
			.map(({ id, vector }) => ({ id, score: dotProduct(queryVector, vector) }))
			.filter(({ score }) => score >= MIN_SCORE)
			.sort((first, second) => second.score - first.score)
			.slice(0, 50);

		self.postMessage({ type: "results", requestId, scores });
	} catch (error) {
		self.postMessage({
			type: "error",
			requestId,
			message: error instanceof Error ? error.message : "Semantic search could not be initialized.",
		});
	}
});
