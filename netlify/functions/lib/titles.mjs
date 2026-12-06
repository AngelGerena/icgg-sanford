// Turns a raw YouTube service title into clean parts:
//   { title, ref, by }
// e.g. "La Cosecha Gálatas 6:9 Pastora Irene Familia🔥🙌"
//   -> { title: "La Cosecha", ref: "Gálatas 6:9", by: "Pastora Irene Familia" }
// Spanish-first, built for ICGG's channel titling.

const BOOKS = ['Génesis', 'Éxodo', 'Levítico', 'Números', 'Deuteronomio', 'Josué', 'Jueces', 'Rut', 'Samuel', 'Reyes', 'Crónicas', 'Esdras', 'Nehemías', 'Ester', 'Job', 'Salmos', 'Proverbios', 'Eclesiastés', 'Cantares', 'Isaías', 'Jeremías', 'Lamentaciones', 'Ezequiel', 'Daniel', 'Oseas', 'Joel', 'Amós', 'Abdías', 'Jonás', 'Miqueas', 'Nahúm', 'Habacuc', 'Sofonías', 'Hageo', 'Zacarías', 'Malaquías', 'Mateo', 'Marcos', 'Lucas', 'Juan', 'Hechos', 'Romanos', 'Corintios', 'Gálatas', 'Efesios', 'Filipenses', 'Colosenses', 'Tesalonicenses', 'Timoteo', 'Tito', 'Filemón', 'Hebreos', 'Santiago', 'Pedro', 'Judas', 'Apocalipsis'];

const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/c(?=[ei])/g, 's').replace(/z/g, 's');
const BOOK_KEYS = new Map();
for (const b of BOOKS) {
  const k = fold(b);
  BOOK_KEYS.set(k, b);
  if (k.endsWith('s')) BOOK_KEYS.set(k.slice(0, -1), b); // "proverbio", "salmo"
}
BOOK_KEYS.set('salmo', 'Salmo');

const STOP = new Set(['la', 'el', 'los', 'las', 'de', 'del', 'en', 'y', 'con', 'para', 'por', 'al']);
const PROPER = { dios: 'Dios', jesus: 'Jesús', jesucristo: 'Jesucristo', cristo: 'Cristo', espiritu: 'Espíritu', santo: 'Santo', senor: 'Señor', jehova: 'Jehová', padre: 'Padre', sanford: 'Sanford', biblia: 'Biblia', gracia: 'Gracia', gloria: 'Gloria' };
const ACCENTS = { corazon: 'corazón', accion: 'acción', mayordomia: 'mayordomía', oracion: 'oración', adoracion: 'adoración', bendicion: 'bendición', salvacion: 'salvación', mision: 'misión', vision: 'visión', uncion: 'unción', cosecha: 'cosecha', ayuno: 'ayuno', congregacional: 'congregacional', dia: 'día', mas: 'más', restaurado: 'restaurado' };

const titleCase = (s) => s.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

function stripEmoji(s) {
  return s
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}️‍]/gu, ' ')
    .replace(/[àèìòù]/g, (c) => ({ à: 'á', è: 'é', ì: 'í', ò: 'ó', ù: 'ú' })[c])
    .replace(/[ÀÈÌÒÙ]/g, (c) => ({ À: 'Á', È: 'É', Ì: 'Í', Ò: 'Ó', Ù: 'Ú' })[c]);
}

function findRef(s) {
  const re = /(?:\b([123])\s*)?([A-Za-zÁÉÍÓÚÑáéíóúñü]{3,})\.?\s*(\d{1,3})\s*[:.]\s*(\d{1,3}(?:\s*[-–:,]\s*\d{1,3})*)/g;
  let m;
  while ((m = re.exec(s))) {
    const book = BOOK_KEYS.get(fold(m[2]));
    if (!book) continue;
    const nums = m[4].match(/\d{1,3}/g) || [];
    const verses = nums.length > 1 ? `${nums[0]}-${nums[nums.length - 1]}` : nums[0];
    return { text: `${m[1] ? m[1] + ' ' : ''}${book} ${m[3]}:${verses}`, start: m.index, end: m.index + m[0].length };
  }
  return null;
}

function findPreacher(s) {
  const re = /\b(pastora|pastor|ap[oó]stol|evangelista|profeta|hermana|hermano|p)\b\.?\s*[,:.]?\s+((?:[A-Za-zÁÉÍÓÚÑáéíóúñü]+\s*){1,3})/i;
  const m = re.exec(s);
  if (!m) return null;
  let role = m[1].toLowerCase();
  const normRole = role.normalize('NFD').replace(/[̀-ͯ]/g, '');
  role = role === 'p' ? 'Pastor'
    : role === 'pastora' ? 'Pastora'
    : normRole === 'apostol' ? 'Apóstol'
    : titleCase(role);
  const words = m[2].trim().split(/\s+/);
  const name = [];
  for (const w of words) { if (STOP.has(w.toLowerCase()) || name.length === 3) break; name.push(w); }
  if (!name.length) return null;
  const full = titleCase(name.join(' '));
  const used = m[1].length + m[0].slice(m[1].length).indexOf(name[name.length - 1]) + name[name.length - 1].length;
  return { text: `${role} ${full}`, start: m.index, end: m.index + used };
}

function tidyTitle(s) {
  let t = s.replace(/[|•·_~*#"“”]+/g, ' ').replace(/\s*[,.:;\-—]+\s*$/g, '').replace(/^\s*[,.:;\-—]+\s*/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const words = t.toLowerCase().split(' ');
  t = words.map((w, i) => {
    const bare = w.replace(/[^\p{L}0-9]/gu, '');
    const k = bare.normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (PROPER[k]) return w.replace(bare, PROPER[k]);
    let fixed = ACCENTS[k] ? w.replace(bare, ACCENTS[k]) : w;
    // Title Case: capitalize each significant word (keep short connectors lowercase, except first)
    if (i === 0 || !STOP.has(k)) {
      fixed = fixed.replace(/\p{L}/u, (c) => c.toUpperCase());
    }
    return fixed;
  }).join(' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function parseTitle(raw) {
  let s = stripEmoji(raw || '').replace(/\s+/g, ' ').trim();
  const ref = findRef(s);
  if (ref) s = (s.slice(0, ref.start) + ' ' + s.slice(ref.end)).replace(/\s+/g, ' ');
  const by = findPreacher(s);
  let rest = s;
  if (by) rest = s.slice(0, by.start) + ' ' + s.slice(by.end);
  const title = tidyTitle(rest);
  return { title, ref: ref ? ref.text : '', by: by ? by.text : '' };
}
