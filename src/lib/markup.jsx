// Light markup for question text: paragraphs, **bold**, *italic*, math
// between $ signs (KaTeX), | tables |, and [[pictures]] for kindergarten to
// grade 2 (src/lib/pictures.js).
import katex from 'katex';
import 'katex/dist/katex.min.css';
import Pic from '../components/Pictures.jsx';

function inline(text, key = 'i') {
  const out = [];
  const re = /\[\[([a-z]+)(?::([^\]]*))?\]\]|\$([^$]+)\$|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let m;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] != null) {
      out.push(<Pic key={`${key}${n++}`} name={m[1]} arg={m[2] || ''} />);
    } else if (m[3] != null) {
      let html;
      try { html = katex.renderToString(m[3].replace(/\\frac\b/g, '\\dfrac'), { throwOnError: false, output: 'html' }); } catch { html = null; }
      out.push(html ? <span key={`${key}${n++}`} dangerouslySetInnerHTML={{ __html: html }} /> : m[0]);
    } else if (m[4] != null) out.push(<strong key={`${key}${n++}`}>{inline(m[4], `${key}b${n}`)}</strong>);
    else out.push(<em key={`${key}${n++}`}>{inline(m[5], `${key}e${n}`)}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function table(lines, key) {
  const rows = lines
    .filter((l) => !/^\|\s*:?-{2,}/.test(l.trim()))
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  const [head, ...body] = rows;
  return (
    <div key={key} className="my-3 overflow-x-auto">
      <table className="border-collapse text-[0.95em]">
        <thead>
          <tr>{head.map((c, i) => <th key={i} className="border border-ink/30 bg-ink/5 px-3 py-1.5 text-left font-semibold">{inline(c)}</th>)}</tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j} className="border border-ink/30 px-3 py-1.5">{inline(c)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Markup({ text, className = '' }) {
  const blocks = String(text || '').split(/\n\s*\n/);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => l.trim().startsWith('|'))) return table(lines, i);
        return (
          <p key={i} className="mb-2 last:mb-0">
            {lines.map((l, j) => (
              <span key={j}>{j > 0 && <br />}{inline(l, `${i}-${j}-`)}</span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export function InlineMarkup({ text }) {
  return <>{inline(String(text || ''))}</>;
}

// Plain text for files (answer key in a text download).
export const plain = (s) => String(s || '').replace(/\[\[([a-z]+)(?::([^\]]*))?\]\]/g, '(picture)').replace(/\$([^$]+)\$/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1');
