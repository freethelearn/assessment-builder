// Drawings for picture tokens in kindergarten to grade 2 questions. Objects
// use the device's emoji; math models are small SVGs sized in em, so they
// grow with the text (larger on young-grade screens and printouts).
import { OBJECTS, parseToken, tokenSpeech } from '../lib/pictures.js';

const INK = '#0f1419';
const FILL = 'rgb(var(--brand-rgb) / 0.85)';

function Svg({ w, h, label, children, size = 1 }) {
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${w} ${h}`} width={`${(w / 20) * size}em`} height={`${(h / 20) * size}em`} className="pic-svg inline-block align-middle" style={{ maxWidth: '100%' }}>
      {children}
    </svg>
  );
}

// Objects sit in rows of five, like a ten frame, so they can be counted.
function Objects({ name, n, label }) {
  const e = OBJECTS[name][2];
  return (
    <span role="img" aria-label={label} className="pic-objects inline-grid align-middle" style={{ gridTemplateColumns: `repeat(${Math.min(n, 5)}, 1.2em)`, rowGap: '0.15em' }}>
      {Array.from({ length: n }, (_, i) => <span key={i} aria-hidden className="text-center">{e}</span>)}
    </span>
  );
}

function TenFrame({ n, label }) {
  const frames = n > 10 ? 2 : 1;
  const c = 22;
  const W = 5 * c + 4;
  const H = frames * (2 * c) + (frames - 1) * 10 + 4;
  return (
    <Svg w={W} h={H} label={label} size={1.3}>
      {Array.from({ length: frames }, (_, f) => (
        <g key={f} transform={`translate(2 ${2 + f * (2 * c + 10)})`}>
          {Array.from({ length: 10 }, (_, i) => {
            const x = (i % 5) * c;
            const y = Math.floor(i / 5) * c;
            const on = f * 10 + i < n;
            return (
              <g key={i}>
                <rect x={x} y={y} width={c} height={c} fill="white" stroke={INK} strokeWidth="1.5" />
                {on && <circle cx={x + c / 2} cy={y + c / 2} r={c / 2 - 4} fill={INK} />}
              </g>
            );
          })}
        </g>
      ))}
    </Svg>
  );
}

function Blocks({ h = 0, t, o, label }) {
  const u = 8;
  const flatW = 10 * u;
  const parts = [];
  let x = 2;
  for (let i = 0; i < h; i++) {
    parts.push(<g key={`h${i}`}>{Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_, c) => <rect key={`${r}-${c}`} x={x + c * u} y={2 + r * u} width={u} height={u} fill={FILL} stroke={INK} strokeWidth="0.8" />))}</g>);
    x += flatW + 8;
  }
  for (let i = 0; i < t; i++) {
    parts.push(<g key={`t${i}`}>{Array.from({ length: 10 }, (_, r) => <rect key={r} x={x} y={2 + r * u} width={u} height={u} fill={FILL} stroke={INK} strokeWidth="0.8" />)}</g>);
    x += u + 5;
  }
  if (t || h) x += 6;
  for (let i = 0; i < o; i++) {
    const col = Math.floor(i / 5);
    const row = i % 5;
    parts.push(<rect key={`o${i}`} x={x + col * (u + 4)} y={2 + 10 * u - (row + 1) * (u + 4) + 4} width={u} height={u} fill={FILL} stroke={INK} strokeWidth="0.8" />);
  }
  x += Math.ceil(o / 5) * (u + 4);
  return <Svg w={Math.max(x + 2, 20)} h={10 * u + 4} label={label} size={1.2}>{parts}</Svg>;
}

function Clock({ hh, mm, label }) {
  const r = 46;
  const cx = 50;
  const cy = 50;
  const ang = (deg) => ((deg - 90) * Math.PI) / 180;
  const hourDeg = ((hh % 12) + mm / 60) * 30;
  const minDeg = mm * 6;
  return (
    <Svg w={100} h={100} label={label} size={1.6}>
      <circle cx={cx} cy={cy} r={r} fill="white" stroke={INK} strokeWidth="3" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = ang(i * 6);
        const r1 = i % 5 ? r - 4 : r - 8;
        return <line key={i} x1={cx + r1 * Math.cos(a)} y1={cy + r1 * Math.sin(a)} x2={cx + (r - 1) * Math.cos(a)} y2={cy + (r - 1) * Math.sin(a)} stroke={INK} strokeWidth={i % 5 ? 0.8 : 2} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const a = ang((i + 1) * 30);
        return <text key={i} x={cx + (r - 17) * Math.cos(a)} y={cy + (r - 17) * Math.sin(a) + 4.5} textAnchor="middle" fontSize="12" fontWeight="700" fill={INK} fontFamily="Inter Variable, system-ui, sans-serif">{i + 1}</text>;
      })}
      <line x1={cx} y1={cy} x2={cx + 24 * Math.cos(ang(hourDeg))} y2={cy + 24 * Math.sin(ang(hourDeg))} stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={cx + 36 * Math.cos(ang(minDeg))} y2={cy + 36 * Math.sin(ang(minDeg))} stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="3" fill={INK} />
    </Svg>
  );
}

const COIN = { q: { r: 16, v: '25¢', name: 'quarter' }, n: { r: 14, v: '5¢', name: 'nickel' }, p: { r: 12.5, v: '1¢', name: 'penny' }, d: { r: 11.5, v: '10¢', name: 'dime' } };

function Coins({ list, label }) {
  let x = 2;
  const items = list.map((c, i) => {
    if (c === 'b') {
      const g = <g key={i}><rect x={x} y={4} width={70} height={32} rx="3" fill="#e8f0e3" stroke={INK} strokeWidth="1.5" /><text x={x + 35} y={25} textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} fontFamily="Inter Variable, system-ui, sans-serif">$1</text><text x={x + 6} y={14} fontSize="7" fill={INK}>1</text><text x={x + 64} y={33} fontSize="7" textAnchor="end" fill={INK}>1</text></g>;
      x += 76;
      return g;
    }
    const k = COIN[c];
    const g = (
      <g key={i}>
        <circle cx={x + k.r} cy={20} r={k.r} fill={c === 'p' ? '#f2dfc8' : '#eeeeee'} stroke={INK} strokeWidth="1.5" />
        <circle cx={x + k.r} cy={20} r={k.r - 3} fill="none" stroke={INK} strokeWidth="0.6" />
        <text x={x + k.r} y={20 + 3.5} textAnchor="middle" fontSize={k.r > 13 ? 9.5 : 8} fontWeight="700" fill={INK} fontFamily="Inter Variable, system-ui, sans-serif">{k.v}</text>
      </g>
    );
    x += 2 * k.r + 5;
    return g;
  });
  return <Svg w={x} h={40} label={label} size={1.4}>{items}</Svg>;
}

function polygon(n, r, cx, cy, rot = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((rot - 90 + (360 / n) * i) * Math.PI) / 180;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(' ');
}

function Shape({ name, turn = 0, label }) {
  const st = { fill: FILL, stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round' };
  const W = 80;
  const H = 70;
  let body;
  switch (name) {
    case 'circle': body = <circle cx={40} cy={35} r={28} {...st} />; break;
    case 'oval': body = <ellipse cx={40} cy={35} rx={34} ry={22} {...st} />; break;
    case 'square': body = <rect x={14} y={9} width={52} height={52} {...st} />; break;
    case 'rectangle': body = <rect x={4} y={18} width={72} height={36} {...st} />; break;
    case 'triangle': body = <polygon points="40,6 74,62 6,62" {...st} />; break;
    case 'hexagon': body = <polygon points={polygon(6, 31, 40, 35, 30)} {...st} />; break;
    case 'pentagon': body = <polygon points={polygon(5, 31, 40, 37)} {...st} />; break;
    case 'trapezoid': body = <polygon points="22,14 58,14 76,58 4,58" {...st} />; break;
    case 'rhombus': body = <polygon points="40,4 70,35 40,66 10,35" {...st} />; break;
    case 'halfcircle': body = <path d="M8,52 A32,32 0 0 1 72,52 Z" {...st} />; break;
    case 'cube': body = <g {...st}><polygon points="14,24 50,24 50,62 14,62" /><polygon points="14,24 28,10 64,10 50,24" /><polygon points="50,24 64,10 64,48 50,62" /></g>; break;
    case 'cone': body = <g {...st}><path d="M40,4 L68,56 A28,9 0 0 1 12,56 Z" /><path d="M12,56 A28,9 0 0 1 68,56" fill="none" strokeDasharray="4 3" /></g>; break;
    case 'cylinder': body = <g {...st}><path d="M14,14 L14,56 A26,8 0 0 0 66,56 L66,14" /><ellipse cx={40} cy={14} rx={26} ry={8} /><path d="M14,56 A26,8 0 0 1 66,56" fill="none" strokeDasharray="4 3" /></g>; break;
    case 'sphere': body = <g {...st}><circle cx={40} cy={35} r={29} /><ellipse cx={40} cy={35} rx={29} ry={8} fill="none" strokeWidth="1" strokeDasharray="4 3" /></g>; break;
    default: body = null;
  }
  return <Svg w={W} h={H} label={label} size={1.3}><g transform={turn ? `rotate(${turn} 40 35)` : undefined}>{body}</g></Svg>;
}

function Parts({ shape, n, shaded, unequal, label }) {
  const st = { stroke: INK, strokeWidth: 2 };
  const W = shape === 'rect' ? 96 : 72;
  const H = 72;
  const cells = [];
  if (shape === 'circle') {
    const cx = 36; const cy = 36; const r = 32;
    const weights = Array.from({ length: n }, (_, i) => (unequal && i === 0 ? 2 : 1));
    const total = weights.reduce((a, b) => a + b, 0);
    const cuts = [0];
    for (const k of weights) cuts.push(cuts.at(-1) + (360 * k) / total);
    for (let i = 0; i < n; i++) {
      const a0 = ((cuts[i] - 90) * Math.PI) / 180;
      const a1 = ((cuts[i + 1] - 90) * Math.PI) / 180;
      const large = cuts[i + 1] - cuts[i] > 180 ? 1 : 0;
      cells.push(<path key={i} d={`M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`} fill={i < shaded ? FILL : 'white'} {...st} />);
    }
  } else {
    const x0 = 4; const y0 = 4; const w = W - 8; const h = H - 8;
    if (!unequal && n === 4 && shape === 'square') {
      for (let i = 0; i < 4; i++) cells.push(<rect key={i} x={x0 + (i % 2) * (w / 2)} y={y0 + Math.floor(i / 2) * (h / 2)} width={w / 2} height={h / 2} fill={i < shaded ? FILL : 'white'} {...st} />);
    } else {
      const widths = unequal ? Array.from({ length: n }, (_, i) => (i === 0 ? 2 : 1)) : Array(n).fill(1);
      const total = widths.reduce((a, b) => a + b, 0);
      let x = x0;
      widths.forEach((k, i) => {
        const cw = (w * k) / total;
        cells.push(<rect key={i} x={x} y={y0} width={cw} height={h} fill={i < shaded ? FILL : 'white'} {...st} />);
        x += cw;
      });
    }
  }
  return <Svg w={W} h={H} label={label} size={1.3}>{cells}</Svg>;
}

function Grid({ rows, cols, label }) {
  const c = 16;
  return (
    <Svg w={cols * c + 4} h={rows * c + 4} label={label} size={1.3}>
      {Array.from({ length: rows * cols }, (_, i) => <rect key={i} x={2 + (i % cols) * c} y={2 + Math.floor(i / cols) * c} width={c} height={c} fill={FILL} stroke={INK} strokeWidth="1.5" />)}
    </Svg>
  );
}

function Bar({ len, tag, label }) {
  const u = 12;
  const w = len * u;
  return (
    <Svg w={w + (tag ? 26 : 4)} h={22} label={label} size={1.2}>
      {tag && <text x={4} y={16} fontSize="13" fontWeight="700" fill={INK} fontFamily="Inter Variable, system-ui, sans-serif">{tag}</text>}
      <rect x={tag ? 22 : 2} y={4} width={w} height={14} rx="4" fill={FILL} stroke={INK} strokeWidth="1.5" />
    </Svg>
  );
}

function Cubes({ len, label }) {
  const u = 12;
  return (
    <Svg w={len * u + 4} h={u + 4} label={label} size={1.2}>
      {Array.from({ length: len }, (_, i) => <rect key={i} x={2 + i * u} y={2} width={u} height={u} fill="white" stroke={INK} strokeWidth="1.5" />)}
    </Svg>
  );
}

function Ruler({ len, unit, label }) {
  const u = unit === 'cm' ? 12 : 18;
  const max = len + 2;
  const W = max * u + 16;
  return (
    <Svg w={W} h={50} label={label} size={1.3}>
      <rect x={8} y={4} width={len * u} height={12} rx="3" fill={FILL} stroke={INK} strokeWidth="1.5" />
      <rect x={4} y={22} width={max * u + 8} height={24} fill="white" stroke={INK} strokeWidth="1.5" />
      {Array.from({ length: max + 1 }, (_, i) => (
        <g key={i}>
          <line x1={8 + i * u} y1={22} x2={8 + i * u} y2={31} stroke={INK} strokeWidth="1.2" />
          <text x={8 + i * u} y={42} textAnchor="middle" fontSize="8" fill={INK} fontFamily="Inter Variable, system-ui, sans-serif">{i}</text>
        </g>
      ))}
      <text x={max * u + 10} y={42} textAnchor="end" fontSize="7" fill={INK}>{unit === 'cm' ? 'cm' : 'in'}</text>
    </Svg>
  );
}

function Tally({ n, label }) {
  const marks = [];
  let x = 4;
  for (let g = 0; g < Math.ceil(n / 5); g++) {
    const k = Math.min(5, n - g * 5);
    for (let i = 0; i < Math.min(k, 4); i++) marks.push(<line key={`${g}-${i}`} x1={x + i * 6} y1={4} x2={x + i * 6} y2={28} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />);
    if (k === 5) marks.push(<line key={`${g}-x`} x1={x - 3} y1={24} x2={x + 21} y2={8} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />);
    x += 34;
  }
  return <Svg w={x} h={32} label={label} size={1.1}>{marks}</Svg>;
}

export default function Pic({ name, arg = '' }) {
  const { parts } = parseToken(name, arg);
  const label = tokenSpeech(name, arg);
  const num = (i, d = 0) => (parts[i] != null ? Number(parts[i]) : d);
  if (OBJECTS[name]) return <Objects name={name} n={num(0, 1)} label={label} />;
  switch (name) {
    case 'tenframe': return <TenFrame n={num(0)} label={label} />;
    case 'blocks': {
      const v = String(arg).split(',').map(Number);
      return v.length === 3 ? <Blocks h={v[0]} t={v[1]} o={v[2]} label={label} /> : <Blocks t={v[0]} o={v[1]} label={label} />;
    }
    case 'clock': return <Clock hh={num(0)} mm={num(1)} label={label} />;
    case 'coins': return <Coins list={String(arg).split(',').map((c) => c.trim())} label={label} />;
    case 'shape': return <Shape name={parts[0]} turn={num(1)} label={label} />;
    case 'parts': return <Parts shape={parts[0].replace('-unequal', '')} unequal={/-unequal/.test(parts[0])} n={num(1)} shaded={num(2)} label={label} />;
    case 'grid': return <Grid rows={num(0)} cols={num(1)} label={label} />;
    case 'bar': return <Bar len={num(0)} tag={parts[1]} label={label} />;
    case 'cubes': return <Cubes len={num(0)} label={label} />;
    case 'ruler': return <Ruler len={num(0)} unit={parts[1] || 'in'} label={label} />;
    case 'tally': return <Tally n={num(0)} label={label} />;
    default: return <span>[[{name}]]</span>;
  }
}
