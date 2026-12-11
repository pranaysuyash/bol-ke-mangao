import http from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { pathToFileURL } from "node:url";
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
// The page needs no remote code, no framing and no camera or location. Send
// these on every response so a later markup change cannot widen the surface by
// accident. The speech API is same-origin only.
const securityHeaders = {
	"Content-Security-Policy":
		"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
	"Referrer-Policy": "no-referrer",
	"X-Frame-Options": "DENY",
	"Permissions-Policy": "microphone=(self), camera=(), geolocation=()",
	"Cross-Origin-Resource-Policy": "same-origin",
};
function json(res, code, data) {
	res.writeHead(code, {
		...securityHeaders,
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
// The app holds an unauthenticated, possibly billable speech route. It must not
// be reachable from other devices by accident, so the default bind is loopback.
// Set HOST to listen more widely, for example HOST=0.0.0.0 inside a container.
export function resolveBindHost(env = process.env) {
	return (env.HOST || "").trim() || "127.0.0.1";
}

// App files change on rebuild, so a cached copy can run old code against new
// markup. Serve them uncached, like the API.
const staticHeaders = {
	...securityHeaders,
	"Cache-Control": "no-store",
	"X-Content-Type-Options": "nosniff",
};

export function createAppServer() {
	return http.createServer(async (req, res) => {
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
					...securityHeaders,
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
				...staticHeaders,
				"Content-Type": types[extname(file)] || "application/octet-stream",
			});
			res.end(req.method === "HEAD" ? undefined : body);
		} catch {
			res.writeHead(404, {
				...securityHeaders,
				"Cache-Control": "no-store",
				"Content-Type": "text/plain",
			});
			res.end("Not found");
		}
	});
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	const host = resolveBindHost();
	createAppServer().listen(port, host, () => {
		const shown = host === "0.0.0.0" || host === "::" ? "localhost" : host;
		console.log(`Bol Ke Mangao on http://${shown}:${port} (bound to ${host})`);
	});
}
