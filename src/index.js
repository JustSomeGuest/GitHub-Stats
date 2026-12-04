const API = "https://api.github.com";

const BASE_HEADERS = {
    "User-Agent": "github-stats",
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
};

function json(data, status = 200) {
    return new Response(JSON.stringify(data, null, 2), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "Access-Control-Allow-Origin": "*"
        }
    });
}

function escapeXml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function formatNumber(value) {
    if (typeof value === "number" && Number.isFinite(value)) {
        return value.toLocaleString("en-US");
    }

    const numeric = Number(value);

    if (String(value ?? "").trim() !== "" && Number.isFinite(numeric)) {
        return numeric.toLocaleString("en-US");
    }

    return String(value ?? "");
}

function iconFor(type) {
    const icons = {
        commits: `<path d="M5 12h14M12 5v14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="3" fill="#0d1117" stroke="currentColor" stroke-width="2"/>`,
        files: `<path d="M6 3h8l4 4v14H6z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14 3v5h5M9 12h6M9 16h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
        stars: `<path d="m12 3 2.7 5.6 6.2.9-4.5 4.4 1.1 6.2-5.5-3-5.5 3 1.1-6.2-4.5-4.4 6.2-.9z" fill="currentColor"/>`,
        forks: `<circle cx="7" cy="6" r="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="18" r="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="6" r="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 8v5c0 2 2 3 4 3h4M17 8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
        repos: `<path d="M4 5h16v14H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 9h8M8 13h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
        custom: `<path d="M5 5h14v14H5z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10h8M8 14h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`
    };

    return icons[type] || icons.custom;
}

function renderSvg(label, value, type, iconData = null) {
    const safeLabel = escapeXml(label);
    const safeValue = escapeXml(formatNumber(value));
    const safeIconData = iconData ? escapeXml(iconData) : null;

    const width = Math.max(
        150,
        16 + 18 + 12 + safeLabel.length * 7.2 + 10 + safeValue.length * 8.2 + 16
    );

    const icon = safeIconData
        ? `<image href="${safeIconData}" x="12" y="11" width="18" height="18" preserveAspectRatio="xMidYMid meet"/>`
        : `<g transform="translate(12 11)" color="#58a6ff"><svg width="18" height="18" viewBox="0 0 24 24">${iconFor(type)}</svg></g>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="40" viewBox="0 0 ${width} 40">
<rect x="0.5" y="0.5" width="${width - 1}" height="39" rx="6" fill="#0d1117" stroke="#30363d"/>
${icon}
<text x="42" y="25" font-family="Segoe UI,Arial,sans-serif" font-size="13" fill="#c9d1d9">${safeLabel}</text>
<text x="${42 + safeLabel.length * 7.2 + 8}" y="25" font-family="Segoe UI,Arial,sans-serif" font-size="14" font-weight="700" fill="#e6edf3">${safeValue}</text>
</svg>`;
}

function svgResponse(label, value, type, iconUrl = null) {
    return new Response(renderSvg(label, value, type, iconUrl), {
        headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=300",
            "Access-Control-Allow-Origin": "*"
        }
    });
}

async function customResponse(url) {
    const text = url.searchParams.get("text");
    const label = url.searchParams.get("label");
    const icon = url.searchParams.get("icon");

    if (text === null) {
        return json({ error: "text is required." }, 400);
    }

    if (label === null) {
        return json({ error: "label is required." }, 400);
    }

    let iconData = null;

    if (icon) {
        try {
            const parsed = new URL(icon);

            if (parsed.protocol !== "https:") {
                return json({ error: "icon must be an HTTPS URL." }, 400);
            }

            const response = await fetch(parsed.toString());

            if (!response.ok) {
                return json({ error: `Icon fetch failed (${response.status}).` }, 400);
            }

            const contentType = response.headers.get("content-type") || "";

            if (!contentType.toLowerCase().includes("image/png")) {
                return json({ error: "Icon must be a PNG image." }, 400);
            }

            const buffer = await response.arrayBuffer();

            if (buffer.byteLength > 1024 * 1024) {
                return json({ error: "Icon must be smaller than 1 MB." }, 400);
            }

            iconData = `data:image/png;base64,${bytesToBase64(new Uint8Array(buffer))}`;
        } catch {
            return json({ error: "Unable to load icon." }, 400);
        }
    }

    return svgResponse(label, text, "custom", iconData);
}

function bytesToBase64(bytes) {
    let binary = "";

    for (const byte of bytes) {
        binary += String.fromCharCode(byte);
    }

    return btoa(binary);
}

function base64ToBytes(value) {
    const binary = atob(value);

    return Uint8Array.from(
        binary,
        character => character.charCodeAt(0)
    );
}

async function getEncryptionKey(env) {
    if (!env.TOKEN_ENCRYPTION_KEY) {
        throw new Error("TOKEN_ENCRYPTION_KEY secret is not configured.");
    }

    const raw = base64ToBytes(env.TOKEN_ENCRYPTION_KEY);

    if (raw.length !== 32) {
        throw new Error("TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
    }

    return crypto.subtle.importKey(
        "raw",
        raw,
        "AES-GCM",
        false,
        ["encrypt", "decrypt"]
    );
}

async function encryptCredentials(credentials, env) {
    const key = await getEncryptionKey(env);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode(JSON.stringify(credentials));

    const ciphertext = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        plaintext
    );

    return JSON.stringify({
        version: 1,
        iv: bytesToBase64(iv),
        data: bytesToBase64(new Uint8Array(ciphertext))
    });
}

async function decryptCredentials(record, env) {
    const parsed = JSON.parse(record);

    if (parsed.version !== 1 || !parsed.iv || !parsed.data) {
        throw new Error("Stored token record is invalid.");
    }

    const key = await getEncryptionKey(env);

    const plaintext = await crypto.subtle.decrypt(
        {
            name: "AES-GCM",
            iv: base64ToBytes(parsed.iv)
        },
        key,
        base64ToBytes(parsed.data)
    );

    return JSON.parse(new TextDecoder().decode(plaintext));
}

async function registerToken(request, env) {
    if (!env.TOKENS) {
        return json({ error: "TOKENS KV namespace is not configured." }, 500);
    }

    if (!env.TOKEN_ENCRYPTION_KEY) {
        return json({ error: "TOKEN_ENCRYPTION_KEY secret is not configured." }, 500);
    }

    let body;

    try {
        body = await request.json();
    } catch {
        return json({ error: "Expected a JSON request body." }, 400);
    }

    const username = String(body.username || "").trim();
    const token = String(body.token || "").trim();

    if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
        return json({ error: "Enter a valid GitHub username." }, 400);
    }

    if (!token || token.length > 500) {
        return json({ error: "Enter a valid GitHub token." }, 400);
    }

    const check = await fetch(
        `${API}/users/${encodeURIComponent(username)}/repos?type=owner&per_page=1`,
        {
            headers: {
                ...BASE_HEADERS,
                Authorization: `Bearer ${token}`
            }
        }
    );

    if (check.status === 401) {
        return json({
            error: "GitHub rejected that token. Check it and try again."
        }, 400);
    }

    if (!check.ok) {
        return json({
            error: `GitHub token validation failed (${check.status}).`
        }, 400);
    }

    const idBytes = crypto.getRandomValues(new Uint8Array(24));

    const id = bytesToBase64(idBytes)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "");

    const encrypted = await encryptCredentials(
        { username, token },
        env
    );

    await env.TOKENS.put(id, encrypted);

    return json({
        id,
        username,
        endpoints: {
            commits: `/account/total-commits?id=${id}`,
            files: `/account/total-files?id=${id}`,
            stars: `/account/total-stars?id=${id}`,
            forks: `/account/total-forks?id=${id}`,
            repos: `/account/total-repos?id=${id}`
        }
    });
}

function homePage() {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>JSG GitHub Stats</title>
<style>
:root {
    color-scheme: dark;
    --bg: #0d1117;
    --panel: #161b22;
    --border: #30363d;
    --text: #e6edf3;
    --muted: #9198a1;
    --blue: #2f81f7;
    --green: #238636;
    --green-hover: #2ea043;
}
* { box-sizing: border-box; }
body {
    margin: 0;
    min-height: 100vh;
    background: var(--bg);
    color: var(--text);
    font: 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
}
a {
    color: var(--blue);
    text-decoration: none;
}
a:hover { text-decoration: underline; }
header {
    height: 64px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    padding: 0 24px;
    gap: 14px;
}
.logo {
    width: 32px;
    height: 32px;
    color: var(--text);
    flex-shrink: 0;
}
.header-title {
    font-size: 15px;
    font-weight: 600;
}
.header-label {
    color: var(--muted);
    font-size: 13px;
    margin-left: auto;
}
main {
    width: min(100% - 32px, 680px);
    margin: 48px auto;
}
.page-heading { margin-bottom: 24px; }
h1 {
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.5px;
    margin: 0 0 8px;
}
.subtitle {
    color: var(--muted);
    line-height: 1.6;
    margin: 0;
}
.panel {
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
    margin-bottom: 20px;
}
.panel-heading {
    padding: 16px;
    border-bottom: 1px solid var(--border);
    font-size: 14px;
    font-weight: 600;
}
.panel-body { padding: 16px; }
.steps {
    list-style: none;
    margin: 0;
    padding: 0;
    counter-reset: steps;
}
.steps li {
    position: relative;
    padding: 0 0 18px 40px;
    color: var(--muted);
    line-height: 1.55;
    counter-increment: steps;
}
.steps li:last-child { padding-bottom: 0; }
.steps li::before {
    content: counter(steps);
    position: absolute;
    left: 0;
    top: 0;
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    border: 1px solid var(--border);
    border-radius: 50%;
    background: var(--bg);
    color: var(--text);
    font-size: 12px;
    font-weight: 600;
}
.steps strong { color: var(--text); }
.note {
    margin-top: 18px;
    padding: 12px;
    border: 1px solid #1f6feb66;
    border-radius: 6px;
    background: #1f6feb1a;
    color: #a5c8ff;
    font-size: 12px;
    line-height: 1.6;
}
.btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    min-height: 44px;
    margin-top: 20px;
    padding: 8px 16px;
    border: 1px solid #ffffff1a;
    border-radius: 6px;
    background: var(--green);
    color: white;
    font: inherit;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    text-decoration: none;
    box-shadow: 0 1px 0 #010409;
}
.btn:hover { background: var(--green-hover); }
.features {
    display: grid;
    gap: 12px;
    margin-top: 24px;
}
.feature {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--panel);
}
.feature-icon {
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    color: #58a6ff;
}
.feature-content h3 {
    margin: 0 0 4px;
    font-size: 14px;
    font-weight: 600;
}
.feature-content p {
    margin: 0;
    color: var(--muted);
    font-size: 13px;
    line-height: 1.5;
}
footer {
    text-align: center;
    color: var(--muted);
    font-size: 12px;
    padding: 24px;
}
.disclaimer {
    text-align: center;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.6;
    margin: 10px auto 0;
    max-width: 580px;
}
@media (max-width: 520px) {
    header { padding: 0 16px; }
    main { margin: 28px auto; }
    h1 { font-size: 21px; }
}
</style>
</head>
<body>
<header>
<svg class="logo" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.08-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/>
</svg>
<span class="header-title">JSG GitHub Stats</span>
<span class="header-label">Home</span>
</header>

<main>
<div class="page-heading">
<h1>Dynamic GitHub SVG Statistics</h1>
<p class="subtitle">Generate beautiful SVG cards for your GitHub profile and repositories. Powered by Cloudflare Workers and the GitHub REST API.</p>
</div>

<section class="panel">
<div class="panel-heading">Get Started</div>
<div class="panel-body">
<p style="color: var(--muted); margin-bottom: 16px;">Create a fine-grained personal access token to generate your encrypted setup ID.</p>
<a href="/setup" class="btn">Setup</a>
</div>
</section>

<section class="panel">
<div class="panel-heading">Features</div>
<div class="panel-body">
<div class="features">
<div class="feature">
<svg class="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
<div class="feature-content">
<h3>Account Statistics</h3>
<p>Total commits, files, stars, forks, and repositories across all your public repos.</p>
</div>
</div>
<div class="feature">
<svg class="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h12l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7l4-4z"/><path d="M14 3v6h6"/></svg>
<div class="feature-content">
<h3>Repository Statistics</h3>
<p>Commits, files, stars, and forks for individual repositories.</p>
</div>
</div>
<div class="feature">
<svg class="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 11h8M8 15h5"/></svg>
<div class="feature-content">
<h3>SVG Cards</h3>
<p>Ready-to-embed SVG images with custom labels, text, and optional icons.</p>
</div>
</div>
<div class="feature">
<svg class="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
<div class="feature-content">
<h3>Encrypted Tokens</h3>
<p>Your GitHub token is encrypted with AES-GCM before storage in Cloudflare KV.</p>
</div>
</div>
<div class="feature">
<svg class="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M12 22V12"/></svg>
<div class="feature-content">
<h3>Cloudflare Workers</h3>
<p>Deployed globally on Cloudflare's edge network for fast, reliable performance.</p>
</div>
</div>
<div class="feature">
<svg class="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
<div class="feature-content">
<h3>GitHub REST API</h3>
<p>Real-time data fetched directly from GitHub's official REST API.</p>
</div>
</div>
</div>
</div>
</section>
</main>

<footer>
<div>JSG GitHub Stats · Powered by GitHub REST API</div>
<div style="margin-top: 8px;">Made by <a href="https://github.com/JustSomeGuest" target="_blank" rel="noopener">JustSomeGuest</a></div>
<p class="disclaimer">
Not affiliated with, sponsored by, or endorsed by GitHub, Inc.
GitHub is a trademark of GitHub, Inc.
</p>
</footer>
</body>
</html>`;

    return new Response(html, {
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer"
        }
    });
}

function setupPage() {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>JSG GitHub Stats · Setup</title>
<style>
:root {
    color-scheme: dark;
    --bg: #0d1117;
    --panel: #161b22;
    --border: #30363d;
    --text: #e6edf3;
    --muted: #9198a1;
    --blue: #2f81f7;
    --green: #238636;
    --green-hover: #2ea043;
}
* { box-sizing: border-box; }
body {
    margin: 0;
    min-height: 100vh;
    background: var(--bg);
    color: var(--text);
    font: 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
}
a {
    color: var(--blue);
    text-decoration: none;
}
a:hover { text-decoration: underline; }
header {
    height: 64px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    padding: 0 24px;
    gap: 14px;
}
.logo {
    width: 32px;
    height: 32px;
    color: var(--text);
    flex-shrink: 0;
}
.header-title {
    font-size: 15px;
    font-weight: 600;
}
.header-label {
    color: var(--muted);
    font-size: 13px;
    margin-left: auto;
}
main {
    width: min(100% - 32px, 680px);
    margin: 48px auto;
}
.page-heading { margin-bottom: 24px; }
h1 {
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.5px;
    margin: 0 0 8px;
}
.subtitle {
    color: var(--muted);
    line-height: 1.6;
    margin: 0;
}
.panel {
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
    margin-bottom: 20px;
}
.panel-heading {
    padding: 16px;
    border-bottom: 1px solid var(--border);
    font-size: 14px;
    font-weight: 600;
}
.panel-body { padding: 16px; }
.steps {
    list-style: none;
    margin: 0;
    padding: 0;
    counter-reset: steps;
}
.steps li {
    position: relative;
    padding: 0 0 18px 40px;
    color: var(--muted);
    line-height: 1.55;
    counter-increment: steps;
}
.steps li:last-child { padding-bottom: 0; }
.steps li::before {
    content: counter(steps);
    position: absolute;
    left: 0;
    top: 0;
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    border: 1px solid var(--border);
    border-radius: 50%;
    background: var(--bg);
    color: var(--text);
    font-size: 12px;
    font-weight: 600;
}
.steps strong { color: var(--text); }
.note {
    margin-top: 18px;
    padding: 12px;
    border: 1px solid #1f6feb66;
    border-radius: 6px;
    background: #1f6feb1a;
    color: #a5c8ff;
    font-size: 12px;
    line-height: 1.6;
}
label {
    display: block;
    margin: 16px 0 8px;
    font-weight: 600;
}
input {
    display: block;
    width: 100%;
    min-height: 38px;
    padding: 8px 12px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font: inherit;
    box-shadow: inset 0 1px 0 #010409;
    outline: none;
}
input:focus {
    border-color: var(--blue);
    box-shadow: 0 0 0 3px #2f81f766;
}
button {
    width: 100%;
    min-height: 38px;
    margin-top: 20px;
    padding: 8px 16px;
    border: 1px solid #ffffff1a;
    border-radius: 6px;
    background: var(--green);
    color: white;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 1px 0 #010409;
}
button:hover { background: var(--green-hover); }
button:disabled {
    opacity: .65;
    cursor: wait;
}
.security {
    color: var(--muted);
    font-size: 12px;
    line-height: 1.6;
    margin: 16px 0 0;
}
#status {
    margin-top: 16px;
    overflow-wrap: anywhere;
    line-height: 1.5;
}
#status.error { color: #f85149; }
#status.success { color: #3fb950; }
pre {
    display: none;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 12px;
    color: var(--text);
    margin-top: 16px;
    font: 12px/1.7 ui-monospace, SFMono-Regular, Consolas, monospace;
}
footer {
    text-align: center;
    color: var(--muted);
    font-size: 12px;
    padding: 24px;
}
.disclaimer {
    text-align: center;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.6;
    margin: 10px auto 0;
    max-width: 580px;
}
@media (max-width: 520px) {
    header { padding: 0 16px; }
    main { margin: 28px auto; }
    h1 { font-size: 21px; }
}
</style>
</head>
<body>
<header>
<svg class="logo" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.08-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/>
</svg>
<span class="header-title">JSG GitHub Stats</span>
<span class="header-label">Setup</span>
</header>

<main>
<div class="page-heading">
<h1>Create your stats setup</h1>
<p class="subtitle">Connect your GitHub account to generate SVG statistics for your profile and repositories.</p>
</div>

<section class="panel">
<div class="panel-heading">Before you begin</div>
<div class="panel-body">
<ol class="steps">
<li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">GitHub fine-grained tokens</a>.</li>
<li>Enter a name for your token.</li>
<li>Choose an expiration date that works for you.</li>
<li>Under <strong>Repository access</strong>, select <strong>Public repositories</strong> (read-only access to public repositories).</li>
<li>Under <strong>Permissions</strong> &gt; <strong>Repository permissions</strong>, set <strong>Metadata</strong> and <strong>Contents</strong> to <strong>Read-only</strong>.</li>
<li>Generate the token and copy it. GitHub only shows it once.</li>
<li>Enter your GitHub username and token below.</li>
</ol>
<div class="note">Your token is encrypted with AES-GCM before being stored. It is not included in your SVG URLs. Only grant access to public repositories.</div>
</div>
</section>

<section class="panel">
<div class="panel-heading">GitHub account</div>
<div class="panel-body">
<form id="form">
<label for="username">Username</label>
<input
    id="username"
    name="username"
    type="text"
    placeholder="octocat"
    autocomplete="username"
    required
    maxlength="39"
    pattern="[A-Za-z0-9-]+"
>
<label for="token">Fine-grained personal access token</label>
<input
    id="token"
    name="token"
    type="password"
    placeholder="github_pat_..."
    autocomplete="off"
    required
>
<button id="submit" type="submit">Create setup</button>
</form>
<p class="security">Your token is encrypted before storage and is never displayed again. Your setup ID allows requests for your public statistics, so treat it as a shareable identifier.</p>
<div id="status" role="status" aria-live="polite"></div>
<pre id="result"></pre>
</div>
</section>
</main>

<footer>
<div>JSG GitHub Stats · Powered by GitHub REST API</div>
<div style="margin-top: 8px;">Made by <a href="https://github.com/JustSomeGuest" target="_blank" rel="noopener">JustSomeGuest</a></div>
<p class="disclaimer">
Not affiliated with, sponsored by, or endorsed by GitHub, Inc.
GitHub is a trademark of GitHub, Inc.
</p>
</footer>

<script>
const form = document.getElementById("form");
const button = document.getElementById("submit");
const status = document.getElementById("status");
const result = document.getElementById("result");

form.addEventListener("submit", async event => {
    event.preventDefault();

    button.disabled = true;
    button.textContent = "Creating setup...";
    status.className = "";
    status.textContent = "Validating your GitHub token...";
    result.style.display = "none";

    const username = document.getElementById("username").value.trim();
    const token = document.getElementById("token").value.trim();

    try {
        const response = await fetch("/setup", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, token })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Setup failed.");
        }

        document.getElementById("token").value = "";

        status.className = "success";
        status.textContent = "Setup created successfully! Your SVG endpoints are ready.";

        const base = location.origin;

        result.textContent = Object.entries(data.endpoints)
            .map(([name, path]) => name + ": " + base + path)
            .join("\\n");

        result.style.display = "block";
    } catch (error) {
        status.className = "error";
        status.textContent = error.message || "Something went wrong.";
    } finally {
        button.disabled = false;
        button.textContent = "Create setup";
    }
});
</script>
</body>
</html>`;

    return new Response(html, {
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer"
        }
    });
}

async function getCredentials(id, env) {
    if (!id || !/^[A-Za-z0-9_-]{32}$/.test(id)) {
        throw new Error("A valid setup ID is required. Open /setup first.");
    }

    if (!env.TOKENS) {
        throw new Error("TOKENS KV namespace is not configured.");
    }

    const record = await env.TOKENS.get(id);

    if (!record) {
        throw new Error("Setup ID not found. Open /setup again.");
    }

    return decryptCredentials(record, env);
}

async function github(path, token) {
    const response = await fetch(`${API}${path}`, {
        headers: {
            ...BASE_HEADERS,
            Authorization: `Bearer ${token}`
        }
    });

    if (!response.ok) {
        const remaining = response.headers.get("X-RateLimit-Remaining");
        const reset = response.headers.get("X-RateLimit-Reset");
        const body = await response.text();

        if (response.status === 403 || response.status === 429) {
            throw new Error(
                `GitHub rate limit or permission error. Remaining: ${remaining ?? "unknown"}. Reset: ${reset ?? "unknown"}.`
            );
        }

        if (response.status === 401) {
            throw new Error("GitHub rejected the saved token. Create a new token at /setup.");
        }

        if (response.status === 404) {
            throw new Error("GitHub resource not found.");
        }

        throw new Error(
            `GitHub API returned ${response.status}: ${body.slice(0, 200)}`
        );
    }

    return response.json();
}

async function getRepo(username, repo, token) {
    return github(
        `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}`,
        token
    );
}

async function getCommitCount(username, repo, token) {
    const query = new URLSearchParams({
        per_page: "1"
    });

    const response = await fetch(
        `${API}/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}/commits?${query}`,
        {
            headers: {
                ...BASE_HEADERS,
                Authorization: `Bearer ${token}`
            }
        }
    );

    if (response.status === 409) {
        return 0;
    }

    if (!response.ok) {
        const remaining = response.headers.get("X-RateLimit-Remaining");
        const reset = response.headers.get("X-RateLimit-Reset");

        throw new Error(
            `GitHub commits API returned ${response.status}. Remaining: ${remaining ?? "unknown"}. Reset: ${reset ?? "unknown"}.`
        );
    }

    const link = response.headers.get("Link") || "";
    const lastLink = link.match(/<([^>]+)>;\s*rel="last"/);

    if (lastLink) {
        const lastUrl = new URL(lastLink[1]);
        const lastPage = Number(lastUrl.searchParams.get("page"));

        if (Number.isSafeInteger(lastPage) && lastPage >= 1) {
            return lastPage;
        }
    }

    const data = await response.json();

    return Array.isArray(data) ? data.length : 0;
}

async function getFileCount(username, repo, branch, token) {
    const tree = await github(
        `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
        token
    );

    if (!Array.isArray(tree.tree)) {
        throw new Error("Could not read repository file tree.");
    }

    if (tree.truncated) {
        throw new Error("GitHub truncated this repository's file tree.");
    }

    return tree.tree.filter(item => item.type === "blob").length;
}

async function getRepositories(username, token) {
    const repos = [];

    for (let page = 1; page <= 10; page++) {
        const data = await github(
            `/users/${encodeURIComponent(username)}/repos?type=owner&per_page=100&page=${page}`,
            token
        );

        if (!Array.isArray(data)) {
            throw new Error("Unexpected GitHub repositories response.");
        }

        repos.push(...data);

        if (data.length < 100) {
            return repos;
        }
    }

    throw new Error("Account has more than 1,000 public repositories.");
}

async function runLimited(items, limit, callback) {
    const results = new Array(items.length);
    let index = 0;

    async function worker() {
        while (true) {
            const current = index++;

            if (current >= items.length) {
                return;
            }

            results[current] = await callback(items[current]);
        }
    }

    await Promise.all(
        Array.from(
            { length: Math.min(limit, items.length) },
            () => worker()
        )
    );

    return results;
}

async function getTotals(username, token, key) {
    const repos = await getRepositories(username, token);

    const totals = {
        repos: repos.length,
        stars: 0,
        forks: 0,
        commits: 0,
        files: 0
    };

    for (const repo of repos) {
        totals.stars += repo.stargazers_count || 0;
        totals.forks += repo.forks_count || 0;
    }

    if (key === "commits") {
        const counts = await runLimited(
            repos,
            3,
            repo => getCommitCount(
                repo.owner.login,
                repo.name,
                token
            )
        );

        totals.commits = counts.reduce(
            (sum, count) => sum + count,
            0
        );
    } else if (key === "files") {
        const counts = await runLimited(
            repos,
            3,
            repo => getFileCount(
                repo.owner.login,
                repo.name,
                repo.default_branch,
                token
            )
        );

        totals.files = counts.reduce(
            (sum, count) => sum + count,
            0
        );
    }

    return totals;
}

async function handleRequest(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/setup" && request.method === "GET") {
        return setupPage();
    }

    if (path === "/setup" && request.method === "POST") {
        return registerToken(request, env);
    }

    if (path === "/") {
        return homePage();
    }

    if (path === "/api") {
        return json({
            name: "JSG GitHub Stats",
            setup: "/setup",
            note: "Create your own encrypted token setup before using statistic image endpoints.",
            repository: {
                commits: "/repo/commits?id=ID&repo=REPO",
                files: "/repo/files?id=ID&repo=REPO",
                stars: "/repo/stars?id=ID&repo=REPO",
                forks: "/repo/forks?id=ID&repo=REPO"
            },
            account: {
                totalCommits: "/account/total-commits?id=ID",
                totalFiles: "/account/total-files?id=ID",
                totalStars: "/account/total-stars?id=ID",
                totalForks: "/account/total-forks?id=ID",
                totalRepos: "/account/total-repos?id=ID"
            },
            custom: "/custom?label=LABEL&text=TEXT"
        });
    }

    if (path === "/custom") {
        return customResponse(url);
    }

    if (path.startsWith("/repo/")) {
        const type = path.split("/")[2];

        const repo = url.searchParams.get("repo");
        const id = url.searchParams.get("id");

        if (!repo || !id) {
            return json({
                error: "repo and id are required. Open /setup to create an ID."
            }, 400);
        }

        if (!["commits", "files", "stars", "forks"].includes(type)) {
            return json({ error: "Unknown endpoint." }, 404);
        }

        try {
            const credentials = await getCredentials(id, env);

            const data = await getRepo(
                credentials.username,
                repo,
                credentials.token
            );

            const labels = {
                commits: "Commits",
                files: "Files",
                stars: "Stars",
                forks: "Forks"
            };

            let value;

            if (type === "stars") {
                value = data.stargazers_count ?? 0;
            } else if (type === "forks") {
                value = data.forks_count ?? 0;
            } else if (type === "files") {
                value = await getFileCount(
                    credentials.username,
                    repo,
                    data.default_branch,
                    credentials.token
                );
            } else {
                value = await getCommitCount(
                    credentials.username,
                    repo,
                    credentials.token
                );
            }

            return svgResponse(labels[type], value, type);
        } catch (error) {
            return json({
                error: error.message || "Unable to fetch repository statistics.",
                endpoint: path
            }, 503);
        }
    }

    if (path.startsWith("/account/")) {
        const type = path.split("/")[2];

        const types = {
            "total-commits": "commits",
            "total-files": "files",
            "total-stars": "stars",
            "total-forks": "forks",
            "total-repos": "repos"
        };

        if (!(type in types)) {
            return json({ error: "Unknown endpoint." }, 404);
        }

        const id = url.searchParams.get("id");

        if (!id) {
            return json({
                error: "id is required. Open /setup to create one."
            }, 400);
        }

        try {
            const credentials = await getCredentials(id, env);
            const key = types[type];

            const totals = await getTotals(
                credentials.username,
                credentials.token,
                key
            );

            const labels = {
                commits: "Total commits",
                files: "Total files",
                stars: "Total stars",
                forks: "Total forks",
                repos: "Repositories"
            };

            return svgResponse(
                labels[key],
                totals[key],
                key
            );
        } catch (error) {
            return json({
                error: error.message || "Unable to fetch account statistics.",
                endpoint: path
            }, 503);
        }
    }

    return json({ error: "Endpoint not found." }, 404);
}

export default {
    async fetch(request, env) {
        if (
            request.method !== "GET" &&
            !(request.method === "POST" && new URL(request.url).pathname === "/setup")
        ) {
            return json({ error: "Method not allowed." }, 405);
        }

        try {
            return await handleRequest(request, env);
        } catch (error) {
            return json({
                error: error.message || "Internal error."
            }, 500);
        }
    }
};
