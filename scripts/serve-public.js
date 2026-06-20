import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";

const PUBLIC_DIR = "public";
const PORT = Number(process.env.PORT ?? 4173);
const MIME_TYPES = new Map([
	[".html", "text/html; charset=utf-8"],
	[".css", "text/css; charset=utf-8"],
	[".js", "text/javascript; charset=utf-8"],
	[".json", "application/json; charset=utf-8"],
	[".svg", "image/svg+xml"],
]);

const getFilePath = (requestUrl) => {
	const url = new URL(requestUrl, `http://localhost:${PORT}`);
	const decodedPath = decodeURIComponent(url.pathname);
	const normalizedPath = decodedPath === "/" ? "/index.html" : decodedPath;
	const filePath = path.normalize(path.join(PUBLIC_DIR, normalizedPath));

	if (!filePath.startsWith(path.normalize(PUBLIC_DIR))) {
		return undefined;
	}

	return filePath;
};

const server = http.createServer(async (request, response) => {
	try {
		const filePath = getFilePath(request.url ?? "/");

		if (!filePath) {
			response.writeHead(403);
			response.end("Forbidden");
			return;
		}

		const body = await fs.readFile(filePath);
		const contentType = MIME_TYPES.get(path.extname(filePath)) ?? "application/octet-stream";
		response.writeHead(200, { "content-type": contentType });
		response.end(body);
	} catch (error) {
		if (error.code === "ENOENT") {
			response.writeHead(404);
			response.end("Not found");
			return;
		}

		response.writeHead(500);
		response.end("Server error");
	}
});

server.listen(PORT, () => {
	console.log(`serving http://localhost:${PORT}`);
});
