// Text for the browser's read-aloud voice: markup and picture tokens become
// words, and math signs are said the way a teacher would say them.
import { speakPictures } from './pictures.js';

export const spoken = (s) => speakPictures(String(s || '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/\$([^$]+)\$/g, '$1').replace(/\\times|×/g, ' times ').replace(/\\div|÷/g, ' divided by ').replace(/(\d|\?|\\square)\s*[-−]\s*(?=[\d?])/g, '$1 minus ').replace(/\s\+\s/g, ' plus ').replace(/\s=\s/g, ' equals ').replace(/\\square|□/g, ' blank ').replace(/\|/g, ' '));
