// Pictures for kindergarten to grade 2 questions, written as tokens inside
// question text: [[apple:7]], [[tenframe:6]], [[clock:3:30]]. Pure functions
// here (names, checking, what read-aloud says); the drawings are in
// src/components/Pictures.jsx. See docs/ITEM-FORMAT.md.

// Everyday objects, drawn with the device's own emoji. [singular, plural, emoji]
export const OBJECTS = {
  apple: ['apple', 'apples', '🍎'], banana: ['banana', 'bananas', '🍌'], pear: ['pear', 'pears', '🍐'], strawberry: ['strawberry', 'strawberries', '🍓'],
  carrot: ['carrot', 'carrots', '🥕'], cookie: ['cookie', 'cookies', '🍪'], cupcake: ['cupcake', 'cupcakes', '🧁'], egg: ['egg', 'eggs', '🥚'],
  bread: ['bread', 'loaves of bread', '🍞'], pizza: ['pizza slice', 'pizza slices', '🍕'], milk: ['glass of milk', 'glasses of milk', '🥛'], cup: ['cup', 'cups', '🥤'],
  star: ['star', 'stars', '⭐'], ball: ['ball', 'balls', '⚽'], balloon: ['balloon', 'balloons', '🎈'], kite: ['kite', 'kites', '🪁'],
  drum: ['drum', 'drums', '🥁'], bell: ['bell', 'bells', '🔔'], book: ['book', 'books', '📕'], pencil: ['pencil', 'pencils', '✏️'],
  crayon: ['crayon', 'crayons', '🖍️'], scissors: ['scissors', 'pairs of scissors', '✂️'], bag: ['backpack', 'backpacks', '🎒'], key: ['key', 'keys', '🔑'],
  cap: ['cap', 'caps', '🧢'], sock: ['sock', 'socks', '🧦'], shoe: ['shoe', 'shoes', '👟'], mitten: ['mitten', 'mittens', '🧤'], coat: ['coat', 'coats', '🧥'],
  umbrella: ['umbrella', 'umbrellas', '☂️'], house: ['house', 'houses', '🏠'], bed: ['bed', 'beds', '🛏️'], chair: ['chair', 'chairs', '🪑'],
  car: ['car', 'cars', '🚗'], bus: ['bus', 'buses', '🚌'], truck: ['truck', 'trucks', '🚚'], train: ['train', 'trains', '🚂'], boat: ['boat', 'boats', '⛵'],
  bike: ['bike', 'bikes', '🚲'], plane: ['airplane', 'airplanes', '✈️'], rocket: ['rocket', 'rockets', '🚀'],
  cat: ['cat', 'cats', '🐱'], dog: ['dog', 'dogs', '🐶'], pig: ['pig', 'pigs', '🐷'], cow: ['cow', 'cows', '🐮'], hen: ['hen', 'hens', '🐔'],
  sheep: ['sheep', 'sheep', '🐑'], horse: ['horse', 'horses', '🐴'], rabbit: ['rabbit', 'rabbits', '🐰'], mouse: ['mouse', 'mice', '🐭'], bear: ['bear', 'bears', '🐻'],
  frog: ['frog', 'frogs', '🐸'], duck: ['duck', 'ducks', '🦆'], bird: ['bird', 'birds', '🐦'], owl: ['owl', 'owls', '🦉'], penguin: ['penguin', 'penguins', '🐧'],
  fish: ['fish', 'fish', '🐟'], whale: ['whale', 'whales', '🐳'], crab: ['crab', 'crabs', '🦀'], octopus: ['octopus', 'octopuses', '🐙'], turtle: ['turtle', 'turtles', '🐢'],
  snail: ['snail', 'snails', '🐌'], ant: ['ant', 'ants', '🐜'], bee: ['bee', 'bees', '🐝'], ladybug: ['ladybug', 'ladybugs', '🐞'], butterfly: ['butterfly', 'butterflies', '🦋'],
  caterpillar: ['caterpillar', 'caterpillars', '🐛'], spider: ['spider', 'spiders', '🕷️'], shell: ['shell', 'shells', '🐚'],
  flower: ['flower', 'flowers', '🌼'], tree: ['tree', 'trees', '🌳'], leaf: ['leaf', 'leaves', '🍃'], sprout: ['sprout', 'sprouts', '🌱'], cactus: ['cactus', 'cactuses', '🌵'],
  sun: ['sun', 'suns', '☀️'], moon: ['moon', 'moons', '🌙'], cloud: ['cloud', 'clouds', '☁️'], rain: ['rain cloud', 'rain clouds', '🌧️'], snowflake: ['snowflake', 'snowflakes', '❄️'],
  rainbow: ['rainbow', 'rainbows', '🌈'], tent: ['tent', 'tents', '⛺'], gift: ['gift', 'gifts', '🎁'], paint: ['paint palette', 'paint palettes', '🎨'],
};

// Drawn math models. args says what the part after the colon holds.
export const MODELS = {
  tenframe: 'count 0 to 20',
  blocks: 'tens,ones or hundreds,tens,ones',
  clock: 'hours:minutes',
  coins: 'list of q, d, n, p (quarter, dime, nickel, penny) and b (a one-dollar bill)',
  shape: 'name, then an optional turn in degrees',
  parts: 'shape:parts:shaded, shape is rect, circle or square; add -unequal for unequal parts',
  grid: 'rows:columns',
  bar: 'length in units, then an optional label',
  cubes: 'length in units',
  ruler: 'length:unit, unit in or cm',
  tally: 'count',
};

export const SHAPES = ['circle', 'square', 'triangle', 'rectangle', 'hexagon', 'trapezoid', 'rhombus', 'pentagon', 'oval', 'halfcircle', 'cube', 'cone', 'cylinder', 'sphere'];
export const SOLIDS = new Set(['cube', 'cone', 'cylinder', 'sphere']);

export const TOKEN = /\[\[([a-z]+)(?::([^\]]*))?\]\]/g;

export function parseToken(name, arg = '') {
  const parts = String(arg ?? '').split(':').filter((x) => x !== '');
  return { name, arg: arg ?? '', parts };
}

// Returns an error message, or '' when the token is fine.
export function checkToken(name, arg = '') {
  const { parts } = parseToken(name, arg);
  const int = (v, lo, hi) => /^\d+$/.test(String(v)) && Number(v) >= lo && Number(v) <= hi;
  if (OBJECTS[name]) return !parts.length || int(parts[0], 1, 20) ? '' : `[[${name}]] count must be 1 to 20`;
  switch (name) {
    case 'tenframe': return int(parts[0], 0, 20) ? '' : 'tenframe needs a count 0 to 20';
    case 'blocks': {
      const n = String(arg).split(',');
      return (n.length === 2 || n.length === 3) && n.every((x) => int(x, 0, 9)) ? '' : 'blocks needs tens,ones or hundreds,tens,ones, each 0 to 9';
    }
    case 'clock': return int(parts[0], 1, 12) && int(parts[1], 0, 59) && Number(parts[1]) % 5 === 0 ? '' : 'clock needs hours 1 to 12 and minutes in fives, like clock:3:30';
    case 'coins': return String(arg).split(',').every((c) => ['q', 'd', 'n', 'p', 'b'].includes(c.trim())) && arg ? '' : 'coins lists q, d, n, p or b';
    case 'shape': return SHAPES.includes(parts[0]) && (parts[1] == null || /^-?\d+$/.test(parts[1])) ? '' : `shape must be one of ${SHAPES.join(', ')}`;
    case 'parts': return /^(rect|circle|square)(-unequal)?$/.test(parts[0] || '') && int(parts[1], 2, 8) && int(parts[2], 0, 8) && Number(parts[2]) <= Number(parts[1]) ? '' : 'parts needs shape:parts:shaded, like parts:circle:4:1';
    case 'grid': return int(parts[0], 1, 8) && int(parts[1], 1, 8) ? '' : 'grid needs rows:columns, 1 to 8';
    case 'bar': return /^\d+(\.5)?$/.test(parts[0] || '') && Number(parts[0]) > 0 && Number(parts[0]) <= 15 ? '' : 'bar needs a length 1 to 15';
    case 'cubes': return int(parts[0], 1, 15) ? '' : 'cubes needs a length 1 to 15';
    case 'ruler': return int(parts[0], 1, 15) && (!parts[1] || ['in', 'cm'].includes(parts[1])) ? '' : 'ruler needs a length 1 to 15 and in or cm';
    case 'tally': return int(parts[0], 1, 30) ? '' : 'tally needs a count 1 to 30';
    default: return `unknown picture [[${name}]]`;
  }
}

// What a screen reader and the read-aloud say. Math pictures never say their
// count, time or value, since that is often the answer; a teacher reading
// aloud should do the same.
export function tokenSpeech(name, arg = '') {
  const { parts } = parseToken(name, arg);
  if (OBJECTS[name]) {
    const n = parts[0] ? Number(parts[0]) : 1;
    return n > 1 ? `picture of ${OBJECTS[name][1]}` : `picture of a ${OBJECTS[name][0]}`;
  }
  return {
    tenframe: 'picture of a ten frame',
    blocks: 'picture of base ten blocks',
    clock: 'picture of a clock',
    coins: 'picture of money',
    shape: 'picture of a shape',
    parts: 'picture of a shape in parts',
    grid: 'picture of a rectangle in rows and columns',
    bar: parts[1] ? `picture of bar ${parts[1]}` : 'picture of a bar',
    cubes: 'picture of cubes',
    ruler: 'picture of a ruler',
    tally: 'picture of tally marks',
  }[name] || 'picture';
}

// Every token in a piece of text.
export function tokensIn(text) {
  return [...String(text || '').matchAll(TOKEN)].map((m) => ({ name: m[1], arg: m[2] || '' }));
}

// Text for speech: tokens become their spoken words.
export const speakPictures = (s) => String(s || '').replace(TOKEN, (_, n, a) => ` ${tokenSpeech(n, a || '')} `).replace(/\s+/g, ' ').trim();
