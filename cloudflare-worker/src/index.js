const MAX_MARKDOWN_BYTES = 200_000;
const MAX_MEDIA_FILES = 8;
const MAX_MEDIA_FILE_BYTES = 8 * 1024 * 1024; // 8 MB per asset
const SAFE_MEDIA_FILENAME = /^[a-z0-9][a-z0-9-]{0,79}\.(gif|png|jpe?g|webp|mp4|webm)$/;
const SAFE_POST_PATH = /^src\/posts\/[A-Za-z0-9][A-Za-z0-9._-]{0,140}\.md$/;
const PBKDF2_ITERATIONS = 100_000;
const MIN_PASSWORD_LEN = 6;
const MAX_PASSWORD_LEN = 256;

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

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function utf8ToBase64(str) {
  return bytesToBase64(new TextEncoder().encode(str));
}

function base64ToUtf8(b64) {
  return new TextDecoder().decode(base64ToBytes(b64));
}

function encodeRepoPath(path) {
  return path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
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

function isValidPostPath(filePath) {
  return (
    typeof filePath === 'string' &&
    filePath.length > 0 &&
    !filePath.includes('..') &&
    !filePath.includes('//') &&
    !filePath.includes('\\') &&
    SAFE_POST_PATH.test(filePath)
  );
}

function getLockFilePath(postFilePath) {
  const filename = postFilePath.slice('src/posts/'.length);
  return `.edit-locks/${filename}.json`;
}

async function derivePbkdf2Hash(password, saltBytes, iterations = PBKDF2_ITERATIONS) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return new Uint8Array(derived);
}

async function createArticleLockRecord(password) {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const hashBytes = await derivePbkdf2Hash(password, saltBytes, PBKDF2_ITERATIONS);
  return {
    algorithm: 'pbkdf2-sha256',
    iterations: PBKDF2_ITERATIONS,
    salt: bytesToBase64(saltBytes),
    hash: bytesToBase64(hashBytes),
    updatedAt: new Date().toISOString(),
  };
}

async function verifyPasswordAgainstLock(password, lockRecord) {
  if (
    typeof password !== 'string' ||
    password.length === 0 ||
    password.length > MAX_PASSWORD_LEN ||
    !lockRecord ||
    lockRecord.algorithm !== 'pbkdf2-sha256' ||
    typeof lockRecord.salt !== 'string' ||
    typeof lockRecord.hash !== 'string'
  ) {
    return false;
  }

  const iterations = Number(lockRecord.iterations);
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > PBKDF2_ITERATIONS) {
    return false;
  }

  const saltBytes = base64ToBytes(lockRecord.salt);
  const expectedHash = base64ToBytes(lockRecord.hash);
  if (saltBytes.length < 8 || expectedHash.length !== 32) {
    return false;
  }

  const actualHash = await derivePbkdf2Hash(password, saltBytes, iterations);
  let diff = 0;
  for (let i = 0; i < expectedHash.length; i++) {
    diff |= actualHash[i] ^ expectedHash[i];
  }
  return diff === 0;
}

async function fetchRepoLockFile(owner, repo, targetBranch, headers, lockPath) {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${encodeRepoPath(lockPath)}?ref=${encodeURIComponent(targetBranch)}`,
    { method: 'GET', headers }
  );

  if (res.status === 404) {
    return { notFound: true };
  }
  if (!res.ok) {
    return { error: true };
  }

  const data = await res.json();
  if (!data || typeof data.sha !== 'string' || typeof data.content !== 'string') {
    return { error: true };
  }

  try {
    const lockRecord = JSON.parse(base64ToUtf8(data.content));
    return { sha: data.sha, lockRecord };
  } catch {
    return { error: true };
  }
}

function validateSubmissionPayload(payload, cors) {
  if (!payload || typeof payload.markdown !== 'string') {
    return { errorResponse: jsonResponse({ error: 'Missing markdown content' }, 400, cors) };
  }

  const markdown = payload.markdown.replace(/\r\n/g, '\n').trim();
  const byteLength = new TextEncoder().encode(markdown).byteLength;
  if (byteLength < 20 || byteLength > MAX_MARKDOWN_BYTES) {
    return {
      errorResponse: jsonResponse(
        { error: `Markdown must be between 20 bytes and ${MAX_MARKDOWN_BYTES} bytes` },
        400,
        cors
      ),
    };
  }

  const rawTitle = extractFrontmatterValue(markdown, 'title');
  if (!rawTitle) {
    return {
      errorResponse: jsonResponse({ error: 'Frontmatter must include a title' }, 400, cors),
    };
  }

  const mediaItems = Array.isArray(payload.media) ? payload.media : [];
  if (mediaItems.length > MAX_MEDIA_FILES) {
    return {
      errorResponse: jsonResponse(
        { error: `At most ${MAX_MEDIA_FILES} media files per submission` },
        400,
        cors
      ),
    };
  }

  const validatedMedia = [];
  for (const item of mediaItems) {
    if (!item || typeof item.filename !== 'string' || typeof item.contentBase64 !== 'string') {
      return {
        errorResponse: jsonResponse({ error: 'Invalid media attachment format' }, 400, cors),
      };
    }
    const fname = item.filename.trim().toLowerCase();
    if (!SAFE_MEDIA_FILENAME.test(fname)) {
      return {
        errorResponse: jsonResponse({ error: `Unsupported media filename: ${fname}` }, 400, cors),
      };
    }
    if (!/^[A-Za-z0-9+/=]+$/.test(item.contentBase64)) {
      return {
        errorResponse: jsonResponse({ error: `Invalid base64 encoding for ${fname}` }, 400, cors),
      };
    }
    const approxBytes = Math.floor((item.contentBase64.length * 3) / 4);
    if (approxBytes === 0 || approxBytes > MAX_MEDIA_FILE_BYTES) {
      return {
        errorResponse: jsonResponse(
          { error: `Media file ${fname} exceeds 8 MB limit` },
          400,
          cors
        ),
      };
    }
    validatedMedia.push({ filename: fname, contentBase64: item.contentBase64 });
  }

  return {
    markdown,
    title: cleanSingleLine(rawTitle, 120),
    validatedMedia,
  };
}

async function uploadMediaAssets(owner, repo, targetBranch, headers, validatedMedia, cors) {
  const uploadedMediaPaths = [];
  for (const media of validatedMedia) {
    const mediaPath = `public/media/${media.filename}`;
    const putMediaRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${encodeRepoPath(mediaPath)}`,
      {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `Add media asset: ${media.filename}`,
          content: media.contentBase64,
          branch: targetBranch,
        }),
      }
    );
    if (!putMediaRes.ok) {
      return {
        errorResponse: jsonResponse(
          { error: `Failed to upload media "${media.filename}" to GitHub` },
          502,
          cors
        ),
      };
    }
    uploadedMediaPaths.push(mediaPath);
  }
  return { uploadedMediaPaths };
}

async function dispatchDeployWorkflow(owner, repo, targetBranch, headers) {
  return fetch(
    `https://api.github.com/repos/${owner}/${repo}/actions/workflows/deploy.yml/dispatches`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ref: targetBranch,
      }),
    }
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const supportedRoutes = new Set(['/api/publish', '/api/verify-edit', '/api/edit']);
    if (!supportedRoutes.has(url.pathname) || request.method !== 'POST') {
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

    const owner = encodeURIComponent(env.GITHUB_OWNER.trim());
    const repo = encodeURIComponent(env.GITHUB_REPO.trim());
    const targetBranch = (env.GITHUB_BRANCH || 'main').trim();
    const headers = githubHeaders(env.GITHUB_TOKEN);

    // 1. Verify per-article password (for both /api/verify-edit and /api/edit)
    let verifiedLockInfo = null;
    if (url.pathname === '/api/verify-edit' || url.pathname === '/api/edit') {
      const filePath = typeof payload?.filePath === 'string' ? payload.filePath.trim() : '';
      if (!isValidPostPath(filePath)) {
        return jsonResponse({ error: 'Invalid article file path.' }, 400, cors);
      }

      const lockPath = getLockFilePath(filePath);
      const lockFetch = await fetchRepoLockFile(owner, repo, targetBranch, headers, lockPath);
      if (lockFetch.notFound) {
        return jsonResponse(
          { error: 'This article does not have an edit password configured.' },
          403,
          cors
        );
      }
      if (lockFetch.error) {
        return jsonResponse({ error: 'Unable to verify article password lock.' }, 502, cors);
      }

      const isValid = await verifyPasswordAgainstLock(payload?.password, lockFetch.lockRecord);
      if (!isValid) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        return jsonResponse({ error: 'Incorrect password for this article.' }, 401, cors);
      }

      if (url.pathname === '/api/verify-edit') {
        return jsonResponse({ ok: true }, 200, cors);
      }

      verifiedLockInfo = {
        filePath,
        lockPath,
        lockSha: lockFetch.sha,
      };
    }

    const validation = validateSubmissionPayload(payload, cors);
    if (validation.errorResponse) {
      return validation.errorResponse;
    }

    const { markdown, title, validatedMedia } = validation;

    // 2. Edit an existing article using its verified per-article password
    if (url.pathname === '/api/edit' && verifiedLockInfo) {
      const { filePath, lockPath, lockSha } = verifiedLockInfo;

      if (typeof payload.newEditPassword === 'string' && payload.newEditPassword.length > 0) {
        if (
          payload.newEditPassword.length < MIN_PASSWORD_LEN ||
          payload.newEditPassword.length > MAX_PASSWORD_LEN
        ) {
          return jsonResponse(
            {
              error: `New edit password must be between ${MIN_PASSWORD_LEN} and ${MAX_PASSWORD_LEN} characters.`,
            },
            400,
            cors
          );
        }
      }

      // Fetch current post SHA from GitHub so we can update in place
      const existingRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/${encodeRepoPath(filePath)}?ref=${encodeURIComponent(targetBranch)}`,
        {
          method: 'GET',
          headers,
        }
      );

      if (existingRes.status === 404) {
        return jsonResponse({ error: 'Article file was not found in repository.' }, 404, cors);
      }
      if (!existingRes.ok) {
        return jsonResponse({ error: 'Unable to read existing article from GitHub.' }, 502, cors);
      }

      const existingData = await existingRes.json();
      if (!existingData || typeof existingData.sha !== 'string') {
        return jsonResponse({ error: 'Missing file SHA from GitHub response.' }, 502, cors);
      }

      const mediaResult = await uploadMediaAssets(
        owner,
        repo,
        targetBranch,
        headers,
        validatedMedia,
        cors
      );
      if (mediaResult.errorResponse) {
        return mediaResult.errorResponse;
      }

      // Update per-article password lock if author requested a password change
      let passwordUpdated = false;
      if (typeof payload.newEditPassword === 'string' && payload.newEditPassword.length > 0) {
        const nextLock = await createArticleLockRecord(payload.newEditPassword);
        const putLockRes = await fetch(
          `https://api.github.com/repos/${owner}/${repo}/contents/${encodeRepoPath(lockPath)}`,
          {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              message: `Update edit lock: ${title}`,
              content: utf8ToBase64(`${JSON.stringify(nextLock, null, 2)}\n`),
              sha: lockSha,
              branch: targetBranch,
            }),
          }
        );
        if (!putLockRes.ok) {
          return jsonResponse({ error: 'Failed to update article edit password.' }, 502, cors);
        }
        passwordUpdated = true;
      }

      const putFileRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/${encodeRepoPath(filePath)}`,
        {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            message: `Update article: ${title}`,
            content: utf8ToBase64(`${markdown}\n`),
            sha: existingData.sha,
            branch: targetBranch,
          }),
        }
      );

      if (!putFileRes.ok) {
        return jsonResponse(
          { error: `Failed to update article on "${targetBranch}" in GitHub` },
          502,
          cors
        );
      }

      const putData = await putFileRes.json();
      const dispatchRes = await dispatchDeployWorkflow(owner, repo, targetBranch, headers);

      return jsonResponse(
        {
          ok: true,
          filePath,
          mediaPaths: mediaResult.uploadedMediaPaths,
          branch: targetBranch,
          commitSha: putData?.commit?.sha,
          passwordUpdated,
          workflowDispatched: dispatchRes.ok,
          dispatchStatus: dispatchRes.status,
        },
        200,
        cors
      );
    }

    // 3. POST /api/publish (create new article + its own per-article edit lock)
    const editPassword = typeof payload.editPassword === 'string' ? payload.editPassword : '';
    if (editPassword.length < MIN_PASSWORD_LEN || editPassword.length > MAX_PASSWORD_LEN) {
      return jsonResponse(
        {
          error: `Please set an edit password (${MIN_PASSWORD_LEN}–${MAX_PASSWORD_LEN} characters) for this article.`,
        },
        400,
        cors
      );
    }

    const rawSlug = typeof payload.slug === 'string' && payload.slug ? payload.slug : title;
    const safeSlug = sanitizeSlug(rawSlug);
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const uniqueSuffix = crypto.randomUUID().slice(0, 8);
    const filePath = `src/posts/${stamp}-${safeSlug}-${uniqueSuffix}.md`;
    const lockPath = getLockFilePath(filePath);

    const mediaResult = await uploadMediaAssets(
      owner,
      repo,
      targetBranch,
      headers,
      validatedMedia,
      cors
    );
    if (mediaResult.errorResponse) {
      return mediaResult.errorResponse;
    }

    const lockRecord = await createArticleLockRecord(editPassword);
    const putLockRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${encodeRepoPath(lockPath)}`,
      {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `Add edit lock: ${title}`,
          content: utf8ToBase64(`${JSON.stringify(lockRecord, null, 2)}\n`),
          branch: targetBranch,
        }),
      }
    );

    if (!putLockRes.ok) {
      return jsonResponse(
        { error: 'Failed to store article edit lock on GitHub.' },
        502,
        cors
      );
    }

    const putFileRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${encodeRepoPath(filePath)}`,
      {
        method: 'PUT',
        headers,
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
    const dispatchRes = await dispatchDeployWorkflow(owner, repo, targetBranch, headers);

    return jsonResponse(
      {
        ok: true,
        filePath,
        mediaPaths: mediaResult.uploadedMediaPaths,
        branch: targetBranch,
        commitSha: putData?.commit?.sha,
        workflowDispatched: dispatchRes.ok,
        dispatchStatus: dispatchRes.status,
      },
      201,
      cors
    );
  },
};
