import http from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
const root = resolve("public");
const maxRecording = 8 * 1024 * 1024;
const port = Number(process.env.PORT || 3000);
const speechTimeout = Math.max(100, Math.min(60000, Number(process.env.SPEECH_TIMEOUT_MS) || 60000));
const bodyTimeout = Math.max(100, Math.min(30000, Number(process.env.BODY_TIMEOUT_MS) || 15000));
const types = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".svg": "image/svg+xml",
};
function json(res, code, data) {
	res.writeHead(code, {
		"Content-Type": "application/json; charset=utf-8",
		"Cache-Control": "no-store",
	});
	res.end(JSON.stringify(data));
}
// Read within a total deadline, including clients that trickle bytes forever.
function readBody(req, res, limit) {
  return new Promise(resolve => {
    const chunks = [];
    let bytes = 0, finished = false;
    const finish = value => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => {
      if (finished) return;
      res.setHeader('Connection', 'close');
      json(res, 408, {error:'Request upload timed out. Please try again.'});
      req.resume();
      finish(null);
    }, bodyTimeout);
    req.on('data', chunk => {
      if (finished) return;
      bytes += chunk.length;
      if (bytes <= limit) chunks.push(chunk);
    });
    req.on('end', () => {
      if (finished) return;
      if (!bytes || bytes > limit) {
        json(res, 413, {error:'Request is empty or too large.'});
        return finish(null);
      }
      finish(Buffer.concat(chunks));
    });
    req.on('aborted', () => finish(null));
    req.on('error', () => finish(null));
  });
}
function upstreamSignal(res, timeout) {
  const controller = new AbortController();
  res.once('close', () => { if (!res.writableEnded) controller.abort(); });
  return AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]);
}
http
	.createServer(async (req, res) => {
		const pathname = new URL(req.url, "http://localhost").pathname;
		// Browser pages hosted elsewhere must not trigger local, potentially
		// billable speech requests. Non-browser local clients may omit Origin.
		if (req.method === 'POST' && (pathname === '/api/transcribe' || pathname === '/api/speak') && req.headers.origin) {
			let sameOrigin = false;
			try {
				const origin = new URL(req.headers.origin);
				sameOrigin = origin.protocol === 'http:' && origin.host === req.headers.host &&
					['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname);
			} catch { /* An invalid Origin is never trusted. */ }
			if (!sameOrigin) return json(res, 403, {error: 'Cross-origin request rejected.'});
		}
        if (pathname === "/api/speech-config" && req.method === "GET") {
            try {
                if (!process.env.ASR_URL) throw new Error("No speech service");
                const response = await fetch(new URL("/status", process.env.ASR_URL), {signal: AbortSignal.timeout(3000)});
                if (!response.ok) throw new Error("Speech service is not ready");
                const payload = await response.json();
                if (!['openai', 'local'].includes(payload.provider)) throw new Error("Unknown speech provider");
                return json(res, 200, {provider: payload.provider, ...(payload.cloud_fallback === true && {cloud_fallback: true})});
            } catch { return json(res, 503, {provider: "unavailable"}); }
        }
		if (pathname === "/api/transcribe" && req.method === "POST") {
			const body = await readBody(req, res, maxRecording);
			if (!body) return;
			if (!process.env.ASR_URL)
				return json(res, 503, {
					error:
						"Local transcription is unavailable. Use the transcript field.",
				});
			try {
				const result = await fetch(
					new URL("/transcribe", process.env.ASR_URL),
					{
						method: "POST",
						headers: { "Content-Type": "application/octet-stream" },
						body,
						signal: upstreamSignal(res, speechTimeout),
					},
				);
				const payload = await result.json();
				return json(res, result.status, payload);
			} catch {
				return json(res, 503, {
					error:
						"Transcription is unavailable. Try again or use the transcript field.",
				});
			}
		}
		if (pathname === "/api/speak" && req.method === "POST") {
			const body = await readBody(req, res, 4096);
			if (!body) return;
			if (!process.env.ASR_URL)
				return json(res, 503, { error: "Local voice is unavailable." });
			try {
				const result = await fetch(new URL("/speak", process.env.ASR_URL), {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body,
					signal: upstreamSignal(res, 25000),
				});
				if (!result.ok)
					return json(res, result.status, {
						error: "Local voice is unavailable.",
					});
				const audio = Buffer.from(await result.arrayBuffer());
				if (
					audio.length > 4 * 1024 * 1024 ||
					audio.subarray(0, 4).toString() !== "RIFF"
				)
					throw new Error("Invalid audio");
				res.writeHead(200, {
					"Content-Type": "audio/wav",
					"Cache-Control": "no-store",
				});
				return res.end(audio);
			} catch {
				return json(res, 503, { error: "Local voice is unavailable." });
			}
		}
		if (req.method !== "GET" && req.method !== "HEAD")
			return json(res, 405, { error: "Method not allowed" });
		try {
			const file = resolve(
				root,
				"." + (pathname === "/" ? "/index.html" : pathname),
			);
			if (!file.startsWith(root + "/")) throw new Error("Invalid path");
			const body = await readFile(file);
			res.writeHead(200, {
				"Content-Type": types[extname(file)] || "application/octet-stream",
				"X-Content-Type-Options": "nosniff",
			});
			res.end(req.method === "HEAD" ? undefined : body);
		} catch {
			res.writeHead(404, { "Content-Type": "text/plain" });
			res.end("Not found");
		}
	})
	.listen(port, "0.0.0.0", () =>
		console.log(`Bol Ke Mangao on http://localhost:${port}`),
	);
