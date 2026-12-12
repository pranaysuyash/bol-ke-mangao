import http from "node:http";
import https from "node:https";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { pathToFileURL } from "node:url";
const root = resolve("public");
const maxRecording = 8 * 1024 * 1024;
// A bad PORT used to become NaN and fail later with an unclear listen error.
// Fail here, in one line, before any work starts.
export function resolvePort(env = process.env) {
	const raw = String(env.PORT ?? "").trim();
	if (!raw) return 3000;
	const port = Number(raw);
	if (!Number.isInteger(port) || port < 1 || port > 65535)
		throw new Error(`PORT must be a whole number from 1 to 65535, not "${raw}".`);
	return port;
}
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

// The speech routes are unauthenticated and may cost money. The Origin check
// stops a foreign page, not a local process, so each route has its own request
// allowance over a rolling window. A refusal names the wait in Retry-After.
//
// The default comes from a measured ceiling, not a guess. One turn makes one
// transcribe request and one speak request, so each route sees the turn rate.
// Measured on 11 December 2026 at 390 px: 3.48 s replies held the page to
// 17 turns/min (3.59 s per turn); near-instant replies ran to 102 turns/min only
// because a script can answer with no human pause. A fast person answering a
// pack question is about 20 turns/min. 40 is two times that burst, more than
// twice the measured app ceiling, and still a hard stop below a loop.
export const DEFAULT_SPEECH_LIMIT = 40;
export function resolveSpeechLimit(env = process.env) {
	const raw = Number(env.SPEECH_REQUESTS_PER_MINUTE);
	if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_SPEECH_LIMIT;
	return Math.max(1, Math.min(600, Math.floor(raw)));
}
export function createSpeechLimiter({limit, windowMs, now = () => Date.now()}) {
	const hits = new Map();
	return {
		take(route) {
			const at = now();
			const marks = (hits.get(route) || []).filter((then) => at - then < windowMs);
			if (marks.length >= limit) {
				hits.set(route, marks);
				return {ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (at - marks[0])) / 1000))};
			}
			marks.push(at);
			hits.set(route, marks);
			return {ok: true};
		},
	};
}

// App files change on rebuild, so a cached copy can run old code against new
// markup. Serve them uncached, like the API.
const staticHeaders = {
	...securityHeaders,
	"Cache-Control": "no-store",
	"X-Content-Type-Options": "nosniff",
};

// Speech-route Origin gate. Default is the historical loopback rule.
// BOL_ALLOWED_ORIGINS (comma-separated exact origins, e.g.
// "http://192.168.1.20:3000") additionally admits named LAN origins for
// phone/LAN demos — exact string + matching Host only, never a wildcard.
// Mic capture needs a secure context: serve BOL_TLS_CERT/BOL_TLS_KEY
// (PEM) for https LAN demos, or stay on loopback http.
export function isAllowedSpeechOrigin(originHeader, hostHeader, env = process.env) {
	if (!originHeader || !hostHeader) return false;
	const listed = String(env.BOL_ALLOWED_ORIGINS || "")
		.split(",")
		.map((entry) => entry.trim().replace(/\/$/, ""))
		.filter(Boolean);
	if (listed.includes(originHeader)) {
		try {
			return new URL(originHeader).host === hostHeader;
		} catch { return false; }
	}
	try {
		const origin = new URL(originHeader);
		return (origin.protocol === "http:" || origin.protocol === "https:") && origin.host === hostHeader &&
			["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
	} catch { return false; }
}

export function createAppServer({speechLimit, windowMs = 60000, now, tls} = {}) {
	const limit = speechLimit ?? resolveSpeechLimit();
	const limiter = createSpeechLimiter({limit, windowMs, now});
	const handler = async (req, res) => {
		const pathname = new URL(req.url, "http://localhost").pathname;
		// Browser pages hosted elsewhere must not trigger local, potentially
		// billable speech requests. Non-browser local clients may omit Origin.
		if (req.method === 'POST' && (pathname === '/api/transcribe' || pathname === '/api/speak') && req.headers.origin) {
			if (!isAllowedSpeechOrigin(req.headers.origin, req.headers.host))
				return json(res, 403, {error: 'Cross-origin request rejected.'});
        }
		if (req.method === 'POST' && (pathname === '/api/transcribe' || pathname === '/api/speak')) {
			const gate = limiter.take(pathname);
			if (!gate.ok) {
				res.setHeader('Retry-After', String(gate.retryAfter));
				return json(res, 429, {error: 'Too many speech requests. Wait a moment and try again.'});
			}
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
						headers: { "Content-Type": "application/octet-stream", ...(req.headers['x-bol-force-cloud'] === '1' ? { "X-Bol-Force-Cloud": "1" } : {}) },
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
	};
	return tls ? https.createServer(tls, handler) : http.createServer(handler);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	let port;
	try { port = resolvePort(); }
	catch (error) { console.error(error.message); process.exit(1); }
	const host = resolveBindHost();
	// Optional TLS for LAN phone demos: browsers only allow mic capture in
	// secure contexts, so BOL_TLS_CERT/BOL_TLS_KEY (PEM paths) serve https.
	// A self-signed cert works with a one-time browser warning tap-through.
	let tls;
	if (process.env.BOL_TLS_CERT || process.env.BOL_TLS_KEY) {
		try {
			tls = { cert: readFileSync(process.env.BOL_TLS_CERT), key: readFileSync(process.env.BOL_TLS_KEY) };
		} catch (error) { console.error(`TLS cert/key unreadable: ${error.message}`); process.exit(1); }
	}
	createAppServer({tls}).listen(port, host, () => {
		const shown = host === "0.0.0.0" || host === "::" ? "localhost" : host;
		console.log(`Bol Ke Mangao on ${tls ? "https" : "http"}://${shown}:${port} (bound to ${host})`);
	});
}
