// Everything the browser reads at run time: the district settings and the
// question bank. All of it is plain JSON next to the site, so a district can
// change it on its own server.

import { ALL_GRADES, normGrades } from './grades.js';

const root = (window.FTL_ROOT || './').replace(/\/?$/, '/');
const cache = new Map();

async function getJson(path, fallback) {
  if (cache.has(path)) return cache.get(path);
  const p = fetch(root + path, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : fallback))
    .catch(() => fallback);
  cache.set(path, p);
  return p;
}

export const DEFAULT_CONFIG = {
  siteName: 'Free the Learn Assessment Builder',
  organization: '',
  logo: '',
  brandColor: '#FFD23F',
  subjects: ['math', 'ela'],
  grades: ALL_GRADES,
  showOpenSourceBanner: true,
  repoUrl: '',
  supportEmail: '',
  collectResponsesUrl: '',
};

export async function loadConfig() {
  const c = await getJson('site.config.json', {});
  const config = { ...DEFAULT_CONFIG, ...c };
  // "K" (or 0) is kindergarten; unknown grades are dropped. An empty or
  // unreadable list falls back to every grade.
  config.grades = normGrades(config.grades);
  if (!config.grades.length) config.grades = ALL_GRADES;
  const hex = /^#?([0-9a-f]{6})$/i.exec(config.brandColor || '') ? config.brandColor.replace('#', '') : 'ffd23f';
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
  document.documentElement.style.setProperty('--brand', `#${hex}`);
  document.documentElement.style.setProperty('--brand-rgb', rgb);
  return config;
}

export const loadBlueprint = (subject, grade) => getJson(`content/blueprints/${subject}-${grade}.json`, null);
export const loadItems = async (subject, grade) => (await getJson(`content/items/${subject}-${grade}.json`, { items: [] })).items || [];
export const loadPassages = async (grade) => (await getJson(`content/passages/ela-${grade}.json`, { passages: [] })).passages || [];

export const SUBJECT_NAME = { math: 'Math', ela: 'English language arts' };
export const SUBJECT_SHORT = { math: 'Math', ela: 'ELA' };

export const rootUrl = () => new URL(root, window.location.href).href;
