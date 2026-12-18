// The assessment travels inside the link, after the #. Browsers never send
// that part of a link to a server, so no copy of the assessment, and nothing
// a student types, is stored anywhere but the reader's own browser.

function toBase64Url(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text) {
  const b = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

export async function encodeAssessment(obj) {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'undefined') return 'j' + toBase64Url(json);
  return 'z' + toBase64Url(await pipe(json, new CompressionStream('deflate-raw')));
}

export async function decodeAssessment(hash) {
  const text = hash.replace(/^#/, '');
  if (!text) return null;
  const kind = text[0];
  const bytes = fromBase64Url(text.slice(1));
  const raw = kind === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes;
  return JSON.parse(new TextDecoder().decode(raw));
}

// What the student screen needs: questions and passages, without rubrics or
// explanations. Answer keys stay so the screen can score the practice; the
// banner says this is a practice view.
export function studentCopy(a) {
  return {
    v: 1,
    title: a.title,
    subject: a.subject,
    grade: a.grade,
    instructions: a.instructions || '',
    showScore: a.showScore !== false,
    passages: a.passages || [],
    items: a.items.map(({ rubric, explanation, own, ...rest }) => rest),
  };
}

export function download(filename, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const slug = (s) => String(s || 'assessment').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'assessment';
