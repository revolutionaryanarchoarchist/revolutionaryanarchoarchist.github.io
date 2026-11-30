const MAX_MARKDOWN_BYTES = 200_000;

function getAllowedOrigins(env) {
  return (env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = getAllowedOrigins(env);
  const matched = allowed.includes(origin) ? origin : '';

  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };

  if (matched) {
    headers['Access-Control-Allow-Origin'] = matched;
  }

  return headers;
}

function jsonResponse(data, status, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function sanitizeSlug(input) {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 72) || 'untitled-article'
  );
}

function extractFrontmatterValue(markdown, key) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return '';
  const lineMatch = match[1].match(new RegExp(`^${key}:\\s*(.*)$`, 'm'));
  if (!lineMatch) return '';
  return lineMatch[1].trim().replace(/^["']|["']$/g, '');
}

function cleanSingleLine(input, maxLen) {
  return input.replace(/[\r\n`<>]/g, ' ').trim().slice(0, maxLen);
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'principia-publish-worker',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname !== '/api/publish' || request.method !== 'POST') {
      return jsonResponse({ error: 'Not found' }, 404, cors);
    }

    const origin = request.headers.get('Origin');
    const allowed = getAllowedOrigins(env);
    if (origin && allowed.length > 0 && !allowed.includes(origin)) {
      return jsonResponse({ error: 'Origin not allowed' }, 403, cors);
    }

    if (!env.GITHUB_TOKEN || !env.GITHUB_OWNER || !env.GITHUB_REPO) {
      return jsonResponse({ error: 'Worker GitHub configuration is incomplete' }, 500, cors);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON payload' }, 400, cors);
    }

    if (!payload || typeof payload.markdown !== 'string') {
      return jsonResponse({ error: 'Missing markdown content' }, 400, cors);
    }

    const markdown = payload.markdown.replace(/\r\n/g, '\n').trim();
    const byteLength = new TextEncoder().encode(markdown).byteLength;
    if (byteLength < 20 || byteLength > MAX_MARKDOWN_BYTES) {
      return jsonResponse(
        { error: `Markdown must be between 20 bytes and ${MAX_MARKDOWN_BYTES} bytes` },
        400,
        cors
      );
    }

    const rawTitle = extractFrontmatterValue(markdown, 'title');
    if (!rawTitle) {
      return jsonResponse({ error: 'Frontmatter must include a title' }, 400, cors);
    }

    const title = cleanSingleLine(rawTitle, 120);
    const rawSlug = typeof payload.slug === 'string' && payload.slug ? payload.slug : title;
    const safeSlug = sanitizeSlug(rawSlug);
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const uniqueSuffix = crypto.randomUUID().slice(0, 8);

    const owner = encodeURIComponent(env.GITHUB_OWNER.trim());
    const repo = encodeURIComponent(env.GITHUB_REPO.trim());
    const targetBranch = (env.GITHUB_BRANCH || 'main').trim();
    const filePath = `src/posts/${stamp}-${safeSlug}-${uniqueSuffix}.md`;

    const putFileRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: githubHeaders(env.GITHUB_TOKEN),
        body: JSON.stringify({
          message: `Publish article: ${title}`,
          content: utf8ToBase64(`${markdown}\n`),
          branch: targetBranch,
        }),
      }
    );

    if (!putFileRes.ok) {
      return jsonResponse(
        { error: `Failed to publish article to "${targetBranch}" on GitHub` },
        502,
        cors
      );
    }

    const putData = await putFileRes.json();

    return jsonResponse(
      {
        ok: true,
        filePath,
        branch: targetBranch,
        commitSha: putData?.commit?.sha,
      },
      201,
      cors
    );
  },
};
