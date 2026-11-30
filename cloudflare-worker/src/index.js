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
    const author = cleanSingleLine(
      extractFrontmatterValue(markdown, 'author') || 'Contributing Author',
      80
    );
    const topic = cleanSingleLine(extractFrontmatterValue(markdown, 'topic'), 60);

    const rawSlug = typeof payload.slug === 'string' && payload.slug ? payload.slug : title;
    const safeSlug = sanitizeSlug(rawSlug);
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const uniqueSuffix = crypto.randomUUID().slice(0, 8);

    const owner = encodeURIComponent(env.GITHUB_OWNER.trim());
    const repo = encodeURIComponent(env.GITHUB_REPO.trim());
    const baseBranch = (env.GITHUB_BRANCH || 'main').trim();
    const branchName = `submissions/${stamp}-${safeSlug}-${uniqueSuffix}`;
    const filePath = `src/posts/${stamp}-${safeSlug}-${uniqueSuffix}.md`;
    const headers = githubHeaders(env.GITHUB_TOKEN);

    // 1. Get base branch SHA
    const refRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(baseBranch)}`,
      { headers }
    );
    if (!refRes.ok) {
      return jsonResponse(
        { error: `Could not read base branch "${baseBranch}" on GitHub` },
        502,
        cors
      );
    }
    const refData = await refRes.json();
    const baseSha = refData?.object?.sha;
    if (!baseSha) {
      return jsonResponse({ error: 'Missing base branch commit SHA' }, 502, cors);
    }

    // 2. Create submission branch
    const createBranchRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/refs`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ref: `refs/heads/${branchName}`,
          sha: baseSha,
        }),
      }
    );
    if (!createBranchRes.ok) {
      return jsonResponse({ error: 'Failed to create submission branch on GitHub' }, 502, cors);
    }

    // 3. Commit the Markdown file to src/posts/
    const putFileRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`,
      {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `Add submitted article: ${title}`,
          content: utf8ToBase64(`${markdown}\n`),
          branch: branchName,
        }),
      }
    );
    if (!putFileRes.ok) {
      return jsonResponse({ error: 'Failed to commit article file on GitHub' }, 502, cors);
    }

    // 4. Open Pull Request
    const prBodyLines = [
      'Submitted via the Compose workbench.',
      '',
      `- **Title:** ${title}`,
      `- **Author:** ${author}`,
      ...(topic ? [`- **Topic:** ${topic}`] : []),
      `- **File:** \`${filePath}\``,
      '',
      'Merge this Pull Request to build and publish to GitHub Pages.',
    ];

    const prRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: `New article: ${title}`,
        head: branchName,
        base: baseBranch,
        body: prBodyLines.join('\n'),
      }),
    });

    if (!prRes.ok) {
      return jsonResponse({ error: 'Committed file, but failed to open Pull Request' }, 502, cors);
    }

    const prData = await prRes.json();

    return jsonResponse(
      {
        ok: true,
        filePath,
        pullRequestNumber: prData.number,
        pullRequestUrl: prData.html_url,
      },
      201,
      cors
    );
  },
};
