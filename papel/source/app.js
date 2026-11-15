'use strict';
/* Papel: offline PDF & file toolkit. Everything runs locally in the browser. */
const { PDFDocument, degrees, rgb, StandardFonts } = PDFLib;
pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
  new Blob([document.getElementById('pdfjs-worker').textContent], { type: 'text/javascript' }));

/* ---------- tiny helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';
const baseName = n => n.replace(/\.[^.]+$/, '') || 'file';
const extOf = n => ((n.match(/\.([^.\/]+)$/) || [])[1] || '').toLowerCase();
const tick = () => new Promise(r => setTimeout(r, 0));
const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v;
const pad = (n, w = 3) => String(n).padStart(w, '0');

const ICON = {
  logo: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
  merge: '<path d="M7 4v5a5 5 0 0 0 10 0V4"/><path d="M12 14v6"/><path d="m9 17 3 3 3-3"/>',
  split: '<path d="M12 21v-7"/><path d="M12 14 6 8V4"/><path d="m12 14 6-6V4"/><path d="m4 6 2-2 2 2M16 6l2-2 2 2"/>',
  organize: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>',
  rotl: '<path d="M4 12a8 8 0 1 0 2.34-5.66"/><path d="M4 4v5h5"/>',
  compress: '<path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="m14 10 6-6"/><path d="m4 20 6-6"/>',
  watermark: '<path d="M12 3c3 4 6 7.2 6 11a6 6 0 0 1-12 0c0-3.8 3-7 6-11z"/>',
  pagenum: '<path d="M10 4 8 20"/><path d="M16 4l-2 16"/><path d="M5 9h15"/><path d="M4 15h15"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5L5 20"/>',
  scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M20 16v2a2 2 0 0 1-2 2h-2"/><path d="M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M4 12h16"/>',
  word: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m8.5 12 1.5 6 2-4 2 4 1.5-6"/>',
  excel: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m9 12 6 6"/><path d="m15 12-6 6"/>',
  text: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h6"/><path d="M9 9h1"/>',
  swap: '<path d="M4 7h13"/><path d="m14 4 3 3-3 3"/><path d="M20 17H7"/><path d="m10 14-3 3 3 3"/>',
  upload: '<path d="M12 15V4"/><path d="m7 9 5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
  grip: '<circle cx="9" cy="6" r="1.2" fill="currentColor"/><circle cx="15" cy="6" r="1.2" fill="currentColor"/><circle cx="9" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="18" r="1.2" fill="currentColor"/><circle cx="15" cy="18" r="1.2" fill="currentColor"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  download: '<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/>',
  open: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  back: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevd: '<path d="m6 9 6 6 6-6"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  share: '<path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  sort: '<path d="M7 4v16"/><path d="m4 17 3 3 3-3"/><path d="M13 6h7M13 12h5M13 18h3"/>',
};
const svg = (n, cls = '') => `<svg viewBox="0 0 24 24" class="i ${cls}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- file kinds ---------- */
const EXT = {
  pdf: ['pdf'],
  image: ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif', 'bmp', 'svg', 'avif', 'ico'],
  docx: ['docx'],
  sheet: ['xlsx', 'xls', 'xlsm', 'xlsb', 'ods', 'csv', 'tsv', 'numbers'],
  text: ['txt', 'md', 'markdown', 'html', 'htm', 'json', 'xml', 'log', 'yml', 'yaml', 'ini', 'cfg', 'conf', 'rtf', 'js', 'ts', 'css', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'sql', 'sh', 'bat', 'srt', 'vtt'],
};
const KIND_LABEL = { pdf: 'PDF', image: 'Image', docx: 'Word', sheet: 'Spreadsheet', text: 'Text', other: 'File' };
const KIND_COLOR = { pdf: '#e5484d', image: '#7c5ce6', docx: '#2f6fed', sheet: '#12a150', text: '#6d6a63', other: '#888' };
function kindOf(f) {
  const e = extOf(f.name);
  for (const k in EXT) if (EXT[k].includes(e)) return k;
  if (f.type === 'application/pdf') return 'pdf';
  if (/^image\//.test(f.type)) return 'image';
  if (/^text\//.test(f.type)) return 'text';
  return 'other';
}

/* ---------- option presets ---------- */
const O_SIZE = { k: 'size', t: 'seg', label: 'Page size', choices: [['a4', 'A4'], ['letter', 'Letter'], ['legal', 'Legal']], def: 'a4' };
const O_ORIENT = d => ({ k: 'orient', t: 'seg', label: 'Orientation', choices: [['portrait', 'Portrait'], ['landscape', 'Landscape']], def: d || 'portrait' });
const O_MARGIN = d => ({ k: 'margin', t: 'seg', label: 'Margins', choices: [['0', 'None'], ['28', 'Small'], ['54', 'Normal']], def: d || '54' });
const O_FILTER = d => ({ k: 'filter', t: 'select', label: 'Look', choices: [['none', 'Original'], ['enhance', 'Document, clean'], ['gray', 'Document, grayscale'], ['bw', 'Document, black & white']], def: d || 'none', hint: 'The document settings remove shadows and make the paper white.' });
const O_IMGPAGE = (filter, size, margin, quality) => [
  { k: 'size', t: 'seg', label: 'Page size', choices: [['fit', 'Same as image'], ['a4', 'A4'], ['letter', 'Letter']], def: size },
  { k: 'orient', t: 'seg', label: 'Orientation', choices: [['auto', 'Auto'], ['portrait', 'Portrait'], ['landscape', 'Landscape']], def: 'auto', showIf: o => o.size !== 'fit' },
  { k: 'margin', t: 'seg', label: 'Margins', choices: [['0', 'None'], ['20', 'Small'], ['40', 'Big']], def: margin },
  O_FILTER(filter),
  { k: 'quality', t: 'seg', label: 'File size', choices: [['original', 'Original'], ['balanced', 'Balanced'], ['small', 'Smallest']], def: quality },
];

/* ---------- tools ---------- */
const CATS = [
  { id: 'organize', name: 'Organize PDF', color: 'var(--c-organize)' },
  { id: 'optimize', name: 'Optimize & edit PDF', color: 'var(--c-optimize)' },
  { id: 'topdf', name: 'Convert to PDF', color: 'var(--c-topdf)' },
  { id: 'frompdf', name: 'Convert from PDF', color: 'var(--c-frompdf)' },
  { id: 'other', name: 'Images & spreadsheets', color: 'var(--c-other)' },
];
const TOOLS = [
  { id: 'merge', cat: 'organize', icon: 'merge', name: 'Merge files', desc: 'Put PDFs, images, Word, Excel and text files together in one PDF.', kinds: ['pdf', 'image', 'docx', 'sheet', 'text'], multi: true, min: 2, rotatable: true, btn: 'Merge into one PDF', run: tMerge, empty: 'Add two or more files', kindsHint: 'PDF, images, Word, Excel, CSV, text',
    opts: [{ k: 'size', t: 'seg', label: 'Page size for images & documents', choices: [['a4', 'A4'], ['letter', 'Letter'], ['fit', 'Same as image']], def: 'a4', hint: 'PDF pages keep their own size. “Same as image” only applies to photos.' }] },
  { id: 'split', cat: 'organize', icon: 'split', name: 'Split PDF', desc: 'Save page ranges, or every page, as separate PDFs.', kinds: ['pdf'], btn: 'Split PDF', run: tSplit, dynamicHint: true,
    opts: [{ k: 'mode', t: 'seg', label: 'Split mode', choices: [['ranges', 'Ranges'], ['each', 'Every page'], ['extract', 'Extract']], def: 'ranges' },
      { k: 'ranges', t: 'text', label: 'Pages', ph: 'e.g. 1-3, 5, 8-10', def: '', showIf: o => o.mode !== 'each',
        hint: () => { const p = state.items[0]?.pages; const m = state.opts.mode === 'extract' ? 'All listed pages go into one PDF.' : 'Each range becomes its own PDF.'; return (p ? `This PDF has ${p} pages. ` : '') + m; } }] },
  { id: 'organize', cat: 'organize', icon: 'organize', name: 'Organize pages', desc: 'Reorder, rotate or delete pages.', kinds: ['pdf'], multi: true, btn: 'Save PDF', run: tOrganize, empty: 'Add a PDF to see its pages' },
  { id: 'rotate', cat: 'organize', icon: 'rotate', name: 'Rotate PDF', desc: 'Rotate all pages of a PDF.', kinds: ['pdf'], multi: true, btn: 'Rotate', run: tRotate,
    opts: [{ k: 'angle', t: 'seg', label: 'Rotate by', choices: [['90', '90° right'], ['180', '180°'], ['270', '90° left']], def: '90' }] },
  { id: 'compress', cat: 'optimize', icon: 'compress', name: 'Compress PDF', desc: 'Make a PDF file smaller.', kinds: ['pdf'], multi: true, btn: 'Compress', run: tCompress,
    opts: [{ k: 'level', t: 'seg', label: 'Compression', choices: [['lossless', 'Lossless'], ['recommended', 'Medium'], ['strong', 'Strong'], ['extreme', 'Extreme']], def: 'recommended',
      hint: () => state.opts.level === 'lossless' ? 'Nothing is changed, so text stays selectable. Saves less space.' : 'Pages are saved as images. Saves a lot of space, but text can no longer be selected.' },
      { k: 'gray', t: 'check', label: 'Convert to grayscale', def: false, showIf: o => o.level !== 'lossless' }] },
  { id: 'watermark', cat: 'optimize', icon: 'watermark', name: 'Watermark', desc: 'Print text such as CONFIDENTIAL across the pages.', kinds: ['pdf'], multi: true, btn: 'Add watermark', run: tWatermark,
    opts: [{ k: 'text', t: 'text', label: 'Text', def: 'CONFIDENTIAL' },
      { k: 'wsize', t: 'range', label: 'Size', min: 16, max: 160, step: 2, def: 64, unit: 'pt' },
      { k: 'opacity', t: 'range', label: 'Opacity', min: 5, max: 100, step: 5, def: 25, unit: '%' },
      { k: 'angle', t: 'seg', label: 'Angle', choices: [['45', 'Diagonal'], ['0', 'Horizontal']], def: '45' },
      { k: 'layout', t: 'seg', label: 'Layout', choices: [['single', 'Center'], ['tile', 'Tiled']], def: 'single' },
      { k: 'color', t: 'color', label: 'Color', def: '#d0312d' }] },
  { id: 'pagenum', cat: 'optimize', icon: 'pagenum', name: 'Page numbers', desc: 'Number the pages of a PDF.', kinds: ['pdf'], multi: true, btn: 'Add numbers', run: tPageNum,
    opts: [{ k: 'pos', t: 'select', label: 'Position', choices: [['bc', 'Bottom center'], ['br', 'Bottom right'], ['bl', 'Bottom left'], ['tc', 'Top center'], ['tr', 'Top right'], ['tl', 'Top left']], def: 'bc' },
      { k: 'fmt', t: 'select', label: 'Format', choices: [['{n}', '1'], ['Page {n}', 'Page 1'], ['Page {n} of {t}', 'Page 1 of 9'], ['{n} / {t}', '1 / 9']], def: '{n}' },
      { k: 'start', t: 'number', label: 'Start at', def: 1, min: 0 },
      { k: 'fsize', t: 'range', label: 'Font size', min: 7, max: 24, step: 1, def: 11, unit: 'pt' },
      { k: 'skipFirst', t: 'check', label: 'Skip the first page (cover)', def: false }] },
  { id: 'img2pdf', cat: 'topdf', icon: 'image', name: 'Images to PDF', desc: 'Make a PDF from JPG, PNG or other images.', kinds: ['image'], multi: true, rotatable: true, btn: 'Create PDF', run: tImg2Pdf, opts: O_IMGPAGE('none', 'fit', '0', 'original') },
  { id: 'scan', cat: 'topdf', icon: 'scan', name: 'Scan to PDF', desc: 'Photograph paper documents and save them as a PDF.', kinds: ['image'], multi: true, rotatable: true, camera: true, btn: 'Create PDF', run: tImg2Pdf, opts: O_IMGPAGE('enhance', 'a4', '0', 'balanced'), empty: 'Or add photos you already took' },
  { id: 'word2pdf', cat: 'topdf', icon: 'word', name: 'Word to PDF', desc: 'Convert .docx files to PDF, HTML or plain text.', kinds: ['docx'], multi: true, btn: 'Convert', run: tWord,
    opts: [{ k: 'out', t: 'seg', label: 'Convert to', choices: [['pdf', 'PDF'], ['html', 'HTML'], ['txt', 'Text']], def: 'pdf' }, { ...O_SIZE, showIf: o => o.out === 'pdf' }, { ...O_ORIENT(), showIf: o => o.out === 'pdf' }, { ...O_MARGIN(), showIf: o => o.out === 'pdf' }],
    note: 'Supports .docx (Word 2007+). Old .doc files: open and “Save as .docx” first.' },
  { id: 'excel2pdf', cat: 'topdf', icon: 'excel', name: 'Excel to PDF', desc: 'Convert XLSX, XLS, ODS or CSV files to PDF.', kinds: ['sheet'], multi: true, btn: 'Convert', run: tExcel2Pdf,
    opts: [O_SIZE, O_ORIENT('landscape'), O_MARGIN('28'), { k: 'grid', t: 'check', label: 'Show gridlines', def: true }] },
  { id: 'text2pdf', cat: 'topdf', icon: 'text', name: 'Text & HTML to PDF', desc: 'Convert TXT, Markdown, HTML or JSON files to PDF.', kinds: ['text'], multi: true, btn: 'Convert', run: tText2Pdf,
    opts: [O_SIZE, O_ORIENT(), O_MARGIN(), { k: 'font', t: 'seg', label: 'Font (plain text)', choices: [['sans', 'Sans'], ['serif', 'Serif'], ['mono', 'Mono']], def: 'sans' }, { k: 'fpt', t: 'range', label: 'Font size', min: 8, max: 16, step: 1, def: 11, unit: 'pt' }] },
  { id: 'pdf2img', cat: 'frompdf', icon: 'image', name: 'PDF to JPG / PNG', desc: 'Save each page as a JPG or PNG image.', kinds: ['pdf'], multi: true, btn: 'Convert', run: tPdf2Img,
    opts: [{ k: 'fmt', t: 'seg', label: 'Format', choices: [['jpg', 'JPG'], ['png', 'PNG']], def: 'jpg' }, { k: 'dpi', t: 'seg', label: 'Quality', choices: [['72', 'Screen'], ['150', 'Standard'], ['300', 'Print']], def: '150' }] },
  { id: 'pdf2word', cat: 'frompdf', icon: 'word', name: 'PDF to Word', desc: 'Get the text of a PDF as an editable .docx file.', kinds: ['pdf'], multi: true, btn: 'Convert to Word', run: tPdf2Word,
    opts: [{ k: 'layout', t: 'seg', label: 'Text layout', choices: [['reflow', 'Flowing paragraphs'], ['lines', 'Keep line breaks']], def: 'reflow' }, { k: 'pb', t: 'check', label: 'Start each PDF page on a new page', def: true }],
    note: 'Works on PDFs with real text. Scanned PDFs (photos of pages) have no text to extract.' },
  { id: 'pdf2txt', cat: 'frompdf', icon: 'text', name: 'PDF to Text', desc: 'Get the text of a PDF as a .txt file.', kinds: ['pdf'], multi: true, btn: 'Extract text', run: tPdf2Txt,
    opts: [{ k: 'marks', t: 'check', label: 'Mark where each page starts', def: true }] },
  { id: 'imgconv', cat: 'other', icon: 'swap', name: 'Convert images', desc: 'Change an image’s format or size.', kinds: ['image'], multi: true, rotatable: true, btn: 'Convert images', run: tImgConv,
    opts: [{ k: 'fmt', t: 'seg', label: 'Convert to', choices: [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WEBP']], def: 'jpg' },
      { k: 'q', t: 'range', label: 'Quality', min: 10, max: 100, step: 5, def: 90, unit: '%', showIf: o => o.fmt !== 'png' },
      { k: 'resize', t: 'select', label: 'Size', choices: [['100', 'Keep original size'], ['75', '75%'], ['50', '50%'], ['25', '25%'], ['m2560', 'Max 2560 px'], ['m1920', 'Max 1920 px'], ['m1280', 'Max 1280 px'], ['m800', 'Max 800 px']], def: '100' },
      O_FILTER('none')] },
  { id: 'sheetconv', cat: 'other', icon: 'excel', name: 'Excel ⇄ CSV', desc: 'Convert between XLSX, XLS, ODS, CSV, HTML and JSON.', kinds: ['sheet'], multi: true, btn: 'Convert', run: tSheetConv,
    opts: [{ k: 'fmt', t: 'seg', label: 'Convert to', choices: [['xlsx', 'XLSX'], ['csv', 'CSV'], ['ods', 'ODS'], ['html', 'HTML'], ['json', 'JSON']], def: 'csv', hint: () => state.opts.fmt === 'csv' ? 'Each sheet becomes its own CSV file.' : '' }] },
];
const toolById = id => TOOLS.find(t => t.id === id);
const catColor = t => CATS.find(c => c.id === t.cat).color;
const acceptAttr = T => T.kinds.flatMap(k => EXT[k].map(e => '.' + e)).concat(T.kinds.includes('image') ? ['image/*'] : []).join(',');
const kindsText = T => T.kinds.map(k => k === 'image' ? 'JPG, PNG, WEBP' : k === 'sheet' ? 'XLSX, XLS, ODS, CSV' : k === 'text' ? 'TXT, MD, HTML, JSON' : k === 'docx' ? 'DOCX' : 'PDF').join(', ');

/* ---------- state & routing ---------- */
const state = { tool: null, items: [], opts: {}, results: [], pages: [], pending: [] };
let uid = 0, pendingFiles = null, metaQueue = Promise.resolve();
const view = () => $('#view');

window.addEventListener('hashchange', route);
function route() {
  const T = toolById(location.hash.slice(1));
  const cur = T ? T.id : 'home';
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === cur));
  if (T) openTool(T); else renderHome();
  window.scrollTo(0, 0);
}

/* ---------- home ---------- */
const tileHtml = T => `<button class="tile" data-tool="${T.id}" style="--c:${catColor(T)}"><span class="ti">${svg(T.icon)}</span><b>${esc(T.name)}</b><small>${esc(T.desc)}</small></button>`;
const FEATURED = [['merge', '#5d7bff', '#3247e6', 'Combine any files into one PDF'], ['scan', '#ffad4d', '#ff5c8f', 'Snap paper documents'], ['compress', '#3fd8b0', '#1aa3a0', 'Make big PDFs small'], ['pdf2word', '#a98bff', '#6f4ef0', 'Edit a PDF in Word'], ['img2pdf', '#4fd0ff', '#2f7cf0', 'Photos into one PDF']];
const HERO_ART = `<svg class="hero-art" viewBox="0 0 230 170" aria-hidden="true">
  <g transform="rotate(-12 80 90)"><rect x="40" y="30" width="96" height="124" rx="14" fill="#fff" opacity=".35"/></g>
  <g transform="rotate(8 150 90)"><rect x="104" y="22" width="96" height="124" rx="14" fill="#fff" opacity=".55"/><rect x="118" y="44" width="50" height="8" rx="4" fill="#c7d2ff"/><rect x="118" y="60" width="66" height="6" rx="3" fill="#e3e8ff"/><rect x="118" y="72" width="58" height="6" rx="3" fill="#e3e8ff"/></g>
  <rect x="66" y="26" width="104" height="134" rx="16" fill="#fff"/>
  <rect x="66" y="26" width="104" height="30" rx="16" fill="#ffc23d"/><rect x="66" y="42" width="104" height="14" fill="#ffc23d"/>
  <rect x="80" y="36" width="34" height="10" rx="5" fill="#fff" opacity=".85"/>
  <rect x="80" y="70" width="76" height="7" rx="3.5" fill="#dfe5ff"/><rect x="80" y="84" width="62" height="7" rx="3.5" fill="#dfe5ff"/><rect x="80" y="98" width="70" height="7" rx="3.5" fill="#dfe5ff"/>
  <rect x="80" y="118" width="30" height="18" rx="6" fill="#ff5c8f"/><text x="95" y="131" font-size="9" font-weight="700" fill="#fff" text-anchor="middle" font-family="Poppins,sans-serif">PDF</text>
  <circle cx="176" cy="132" r="22" fill="#2ec4a0" stroke="#fff" stroke-width="4"/><path d="m166 132 7 7 13-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="44" cy="40" r="6" fill="#fff" opacity=".7"/><circle cx="206" cy="30" r="4" fill="#ffc23d"/>
</svg>`;
function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
function renderHome() {
  state.tool = null; clearResults(); state.items = []; state.pages = [];
  document.title = 'Papel: PDF and file tools';
  view().innerHTML = `
  <section class="hero">
    <span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span>
    <div class="hero-in">
      <div class="hero-txt">
        <p class="hi">${greeting()}!</p>
        <h1>What would you like<br>to do with your files?</h1>
        <label class="search">${svg('search')}<input id="q" type="search" placeholder="Search tools" autocomplete="off"></label>
      </div>
      ${HERO_ART}
    </div>
  </section>
  <div class="drop" id="drop" tabindex="0" role="button" aria-label="Choose files">
    <span class="orb">${svg('upload')}</span>
    <div class="dt"><h3>Drop your files here</h3><p>Or tap to choose. Papel will suggest what you can do with them.</p></div>
    <span class="btn primary">Choose files</span>
  </div>
  <div id="suggest"></div>
  <div id="featWrap"><div class="sec-h"><h2>Popular</h2><span>Swipe for more</span></div>
  <div class="feat-row">${FEATURED.map(([id, g1, g2, sub]) => { const T = toolById(id); return `<button class="feat" data-tool="${id}" style="--g1:${g1};--g2:${g2}"><small>${esc(sub)}</small><span class="fi">${svg(T.icon)}</span><span class="chip">${esc(T.name)}</span></button>`; }).join('')}</div></div>
  <div class="sec-h"><h2>All tools</h2><span>${TOOLS.length} tools</span></div>
  <div id="cats">${CATS.map(c => { const ts = TOOLS.filter(t => t.cat === c.id); return `<section class="cat" data-cat="${c.id}" style="--c:${c.color}">
    <button class="cat-h" aria-expanded="true"><span class="folder"></span><span><b>${c.name}</b><br><small>${ts.length} tools</small></span>${svg('chevd', 'chv')}</button>
    <div class="tiles">${ts.map(tileHtml).join('')}</div></section>`; }).join('')}
    <p class="nores" id="nores" hidden>No tools match your search.</p></div>`;
  wireDrop($('#drop'), null);
  $$('[data-tool]', view()).forEach(b => b.onclick = () => { location.hash = b.dataset.tool; });
  $$('.cat-h').forEach(h => h.onclick = () => { const c = h.parentElement; c.classList.toggle('closed'); h.setAttribute('aria-expanded', !c.classList.contains('closed')); });
  $('#q').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    $('#featWrap').hidden = !!q;
    let any = 0;
    $$('.cat').forEach(c => {
      let n = 0;
      $$('.tile', c).forEach(t => { const T = toolById(t.dataset.tool); const hit = !q || (T.name + ' ' + T.desc + ' ' + T.kinds.join(' ') + ' ' + T.id).toLowerCase().includes(q); t.hidden = !hit; n += hit; });
      c.hidden = !n; if (q) c.classList.remove('closed'); any += n;
    });
    $('#nores').hidden = !!any;
  };
  if (state.pending.length) renderSuggest();
}
function renderSuggest() {
  const box = $('#suggest'); if (!box) return;
  const P = state.pending;
  if (!P.length) { box.innerHTML = ''; return; }
  const counts = {}; P.forEach(p => counts[p.kind] = (counts[p.kind] || 0) + 1);
  const fits = TOOLS.map(T => ({ T, n: P.filter(p => T.kinds.includes(p.kind)).length }))
    .filter(x => x.n && (!x.T.min || x.n >= x.T.min) && (x.T.multi || x.n >= 1))
    .sort((a, b) => b.n - a.n);
  box.innerHTML = `<div class="suggest">
    <div class="sg-head"><b>${P.length} file${P.length > 1 ? 's' : ''} added</b>${Object.entries(counts).map(([k, n]) => `<span class="chip2">${n} ${KIND_LABEL[k]}</span>`).join('')}
      <button class="btn sm" id="sgClear">Clear</button></div>
    ${fits.length ? `<p class="muted" style="margin:0 0 12px">Here is what you can do with them:</p><div class="tiles">${fits.map(x => tileHtml(x.T)).join('')}</div>`
      : `<p class="muted">None of the tools can open ${P.length > 1 ? 'these files' : 'this file'}. Supported: PDF, DOCX, XLSX, XLS, ODS, CSV, images and text files.</p>`}
  </div>`;
  $('#sgClear').onclick = () => { state.pending = []; renderSuggest(); };
  $$('.tile', box).forEach(b => b.onclick = () => {
    const T = toolById(b.dataset.tool);
    pendingFiles = P.filter(p => T.kinds.includes(p.kind)).map(p => p.file);
    state.pending = [];
    location.hash = T.id;
  });
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ---------- tool view ---------- */
function openTool(T) {
  clearResults();
  state.tool = T; state.items = []; state.pages = [];
  state.opts = Object.fromEntries((T.opts || []).map(o => [o.k, o.def]));
  document.title = `${T.name} · Papel`;
  view().innerHTML = `
  <section class="hero tool-hero">
    <span class="blob b1"></span><span class="blob b2"></span>
    <div class="hero-in"><div class="hero-txt">
      <button class="back" id="back">${svg('back')} All tools</button>
      <div class="th"><span class="th-ic">${svg(T.icon)}</span><div><h1>${esc(T.name)}</h1><p>${esc(T.desc)}</p></div></div>
    </div></div>
  </section>
  <div id="results"></div>
  <div class="work">
    <div class="sheet">
      ${T.camera ? `<button class="btn lg warm cam-btn" id="camBtn">${svg('camera')} Use camera</button>` : ''}
      <div class="drop" id="drop" tabindex="0" role="button" aria-label="Choose files">
        <span class="orb">${svg('upload')}</span>
        <div class="dt"><h3 id="dropTitle">${esc(T.empty || `Drop ${T.multi ? 'files' : 'a file'} here`)}</h3>
        <p>${T.kindsHint || kindsText(T)}</p></div>
        <span class="btn primary">Choose ${T.multi ? 'files' : 'file'}</span>
      </div>
      <div id="list"></div>
    </div>
    <aside class="panel">
      <h3>Settings</h3>
      <div id="opts"></div>
      <button class="btn lg" id="runBtn" disabled>${esc(T.btn)}</button>
      ${T.note ? `<p class="note">${esc(T.note)}</p>` : ''}
    </aside>
  </div>`;
  $('#back').onclick = () => { location.hash = ''; };
  $('#runBtn').onclick = run;
  if (T.camera) $('#camBtn').onclick = openCamera;
  wireDrop($('#drop'), T);
  renderOpts(); renderList();
  if (pendingFiles) { const f = pendingFiles; pendingFiles = null; addFiles(f); }
}

function renderOpts() {
  const T = state.tool, box = $('#opts'); if (!box || !T) return;
  const visible = (T.opts || []).filter(o => !o.showIf || o.showIf(state.opts));
  if (!visible.length) {
    box.innerHTML = `<p class="muted" style="margin:0 0 16px">${T.id === 'organize' ? 'Drag pages to change the order. Use the buttons on a page to rotate or delete it.' : 'No settings needed.'}</p>`;
    return;
  }
  box.innerHTML = visible.map(o => {
    const v = state.opts[o.k];
    const hint = o.hint ? (typeof o.hint === 'function' ? o.hint() : o.hint) : '';
    const h = hint ? `<div class="hint">${esc(hint)}</div>` : '';
    switch (o.t) {
      case 'seg': return `<div class="opt"><span class="lab">${o.label}</span><div class="seg" data-k="${o.k}">${o.choices.map(([c, l]) => `<button type="button" data-v="${c}" class="${c === v ? 'on' : ''}">${l}</button>`).join('')}</div>${h}</div>`;
      case 'select': return `<div class="opt"><label for="o_${o.k}">${o.label}</label><select id="o_${o.k}" data-k="${o.k}">${o.choices.map(([c, l]) => `<option value="${c}" ${c === v ? 'selected' : ''}>${l}</option>`).join('')}</select>${h}</div>`;
      case 'text': return `<div class="opt"><label for="o_${o.k}">${o.label}</label><input id="o_${o.k}" type="text" data-k="${o.k}" value="${esc(v)}" placeholder="${esc(o.ph || '')}">${h}</div>`;
      case 'number': return `<div class="opt"><label for="o_${o.k}">${o.label}</label><input id="o_${o.k}" type="number" data-k="${o.k}" value="${v}" min="${o.min ?? ''}">${h}</div>`;
      case 'range': return `<div class="opt"><label for="o_${o.k}">${o.label}<output>${v}${o.unit || ''}</output></label><input id="o_${o.k}" type="range" data-k="${o.k}" min="${o.min}" max="${o.max}" step="${o.step}" value="${v}" data-unit="${o.unit || ''}">${h}</div>`;
      case 'check': return `<div class="opt"><label class="check"><input type="checkbox" data-k="${o.k}" ${v ? 'checked' : ''}> ${o.label}</label>${h}</div>`;
      case 'color': return `<div class="opt"><label for="o_${o.k}">${o.label}</label><input id="o_${o.k}" type="color" data-k="${o.k}" value="${v}">${h}</div>`;
    }
  }).join('');
  const rerender = () => { const a = document.activeElement?.id; renderOpts(); if (a) $('#' + a)?.focus(); };
  $$('.seg', box).forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; state.opts[s.dataset.k] = b.dataset.v; renderOpts(); });
  $$('select,input', box).forEach(el => {
    const k = el.dataset.k;
    el.oninput = () => {
      state.opts[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' || el.type === 'number' ? +el.value : el.value;
      if (el.type === 'range') el.previousElementSibling.querySelector('output').textContent = el.value + el.dataset.unit;
    };
    el.onchange = () => { el.oninput(); if (el.type !== 'text' && el.type !== 'range') rerender(); };
  });
}

/* ---------- file list ---------- */
function thumbHtml(it) {
  if (it.thumb) return `<img src="${it.thumb}" alt="" style="transform:rotate(${it.rot}deg)">`;
  if (it.err === 'locked') return `<span class="ext" style="--ec:#333">🔒</span>`;
  return `<span class="ext" style="--ec:${KIND_COLOR[it.kind]}">${esc(extOf(it.name) || '?')}</span>`;
}
const metaText = it => [KIND_LABEL[it.kind], it.pages ? `${it.pages} page${it.pages > 1 ? 's' : ''}` : '', fmtSize(it.size), it.err === 'locked' ? 'password-protected' : it.err ? "can't be read" : ''].filter(Boolean).join(' · ');

function renderList() {
  const T = state.tool, box = $('#list'); if (!box) return;
  const has = T.id === 'organize' ? state.pages.length || state.items.length : state.items.length;
  $('#drop').classList.toggle('compact', !!has);
  $('#dropTitle').textContent = has ? (T.multi ? 'Add more files' : 'Replace the file') : (T.empty || `Drop ${T.multi ? 'files' : 'a file'} here`);
  $('#runBtn').disabled = !(T.id === 'organize' ? state.pages.length : state.items.length);
  if (T.id === 'organize') return renderPages();
  if (!state.items.length) { box.innerHTML = ''; return; }
  const total = state.items.reduce((a, b) => a + b.size, 0);
  box.innerHTML = `<div class="list-head"><span><b>${state.items.length} file${state.items.length > 1 ? 's' : ''}</b> · ${fmtSize(total)}${T.multi && state.items.length > 1 ? ' · drag to reorder' : ''}</span>
    <span class="acts">${T.multi && state.items.length > 1 ? `<button class="btn sm" id="sortAz">${svg('sort')} Sort A–Z</button>` : ''}<button class="btn sm" id="clearAll">${svg('x')} Clear</button></span></div>
    <ul class="files" id="files">${state.items.map((it, i) => `
      <li class="file" data-id="${it.id}">
        ${T.multi ? `<span class="grip" title="Drag to reorder">${svg('grip')}</span>` : ''}
        <span class="thumb">${thumbHtml(it)}</span>
        <span class="meta"><b title="${esc(it.name)}">${esc(it.name)}</b><small>${metaText(it)}</small></span>
        ${T.rotatable && it.kind === 'image' ? `<button class="ibtn" data-act="rot" title="Rotate">${svg('rotate')}</button>` : ''}
        <button class="ibtn danger" data-act="del" title="Remove">${svg('x')}</button>
      </li>`).join('')}</ul>`;
  $('#clearAll').onclick = () => { state.items = []; clearResults(); renderList(); };
  const az = $('#sortAz'); if (az) az.onclick = () => { state.items.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); renderList(); };
  $('#files').onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.closest('.file').dataset.id, it = state.items.find(x => x.id === id);
    if (b.dataset.act === 'del') { state.items = state.items.filter(x => x !== it); clearResults(); renderList(); }
    if (b.dataset.act === 'rot') { it.rot = (it.rot + 90) % 360; const img = b.closest('.file').querySelector('.thumb img'); if (img) img.style.transform = `rotate(${it.rot}deg)`; }
  };
  if (T.multi) sortable($('#files'), '.file', ids => { state.items = ids.map(id => state.items.find(x => x.id === id)); });
}
function updateRow(it) {
  const li = $(`.file[data-id="${it.id}"]`); if (!li) return;
  li.querySelector('.thumb').innerHTML = thumbHtml(it);
  li.querySelector('.meta small').textContent = metaText(it);
}

/* ---------- organize: page grid ---------- */
const SRC_COLORS = ['#e5484d', '#2f6fed', '#12a150', '#e8890c', '#7c5ce6', '#0ea5a4', '#d6409f'];
function renderPages() {
  const box = $('#list');
  if (!state.pages.length) { box.innerHTML = state.items.length ? '<p class="muted" style="margin-top:16px">Loading pages…</p>' : ''; return; }
  const multiSrc = new Set(state.pages.map(p => p.itemId)).size > 1;
  box.innerHTML = `<div class="list-head"><span><b>${state.pages.length} page${state.pages.length > 1 ? 's' : ''}</b> · drag to reorder</span>
    <span class="acts"><button class="btn sm" id="rotAll">${svg('rotate')} Rotate all</button><button class="btn sm" id="rev">${svg('sort')} Reverse</button><button class="btn sm" id="clearAll">${svg('x')} Clear</button></span></div>
    <div class="pages" id="pages">${state.pages.map((p, i) => {
      const si = state.items.findIndex(x => x.id === p.itemId);
      return `<div class="pcard" data-id="${p.id}">
        <span class="grip">${svg('grip')}</span>
        <div class="pact"><button class="ibtn" data-act="l" title="Rotate left">${svg('rotl')}</button><button class="ibtn" data-act="r" title="Rotate right">${svg('rotate')}</button><button class="ibtn danger" data-act="d" title="Delete page">${svg('trash')}</button></div>
        <div class="pthumb">${p.thumb ? `<img src="${p.thumb}" alt="Page ${p.idx + 1}" style="${rotStyle(p)}">` : ''}</div>
        ${multiSrc ? `<span class="src" style="--sc:${SRC_COLORS[si % SRC_COLORS.length]}" title="${esc(state.items[si]?.name || '')}"></span>` : ''}
        <span class="pnum">${i + 1}${multiSrc ? '' : ''}</span>
      </div>`;
    }).join('')}</div>`;
  $('#clearAll').onclick = () => { state.items = []; state.pages = []; clearResults(); renderList(); };
  $('#rev').onclick = () => { state.pages.reverse(); renderPages(); };
  $('#rotAll').onclick = () => { state.pages.forEach(p => p.rot = (p.rot + 90) % 360); renderPages(); };
  $('#pages').onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const card = b.closest('.pcard'), p = state.pages.find(x => x.id === card.dataset.id);
    if (b.dataset.act === 'd') { state.pages = state.pages.filter(x => x !== p); renderList(); return; }
    p.rot = (p.rot + (b.dataset.act === 'r' ? 90 : 270)) % 360;
    const img = card.querySelector('img'); if (img) img.style.cssText = rotStyle(p);
  };
  sortable($('#pages'), '.pcard', ids => { state.pages = ids.map(id => state.pages.find(x => x.id === id)); $$('#pages .pnum').forEach((n, i) => n.textContent = i + 1); });
}
const rotStyle = p => `transform:rotate(${p.rot}deg)${p.rot % 180 ? ' scale(.74)' : ''}`;

/* ---------- drag-to-reorder (mouse + touch via grip) ---------- */
function sortable(container, sel, onDone) {
  container.addEventListener('pointerdown', e => {
    const item = e.target.closest(sel);
    if (!item || e.button !== 0 || e.target.closest('button,a,input,select')) return;
    if (e.pointerType !== 'mouse' && !e.target.closest('.grip')) return;
    const sx = e.clientX, sy = e.clientY, rect = item.getBoundingClientRect(), ox = sx - rect.left, oy = sy - rect.top;
    const isGrid = getComputedStyle(container).display === 'grid';
    let ghost = null, scrollTimer = null, lastY = sy;
    const move = ev => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        ghost = item.cloneNode(true); ghost.classList.add('ghost');
        ghost.style.width = rect.width + 'px'; ghost.style.height = rect.height + 'px';
        document.body.append(ghost); item.classList.add('placeholder'); document.body.classList.add('sorting');
        scrollTimer = setInterval(() => { if (lastY < 70) scrollBy(0, -14); else if (lastY > innerHeight - 70) scrollBy(0, 14); }, 16);
      }
      ev.preventDefault(); lastY = ev.clientY;
      ghost.style.transform = `translate(${ev.clientX - ox}px,${ev.clientY - oy}px) rotate(1.5deg)`;
      const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(sel);
      if (over && over !== item && container.contains(over)) {
        const r = over.getBoundingClientRect();
        const after = isGrid ? ev.clientX > r.left + r.width / 2 : ev.clientY > r.top + r.height / 2;
        container.insertBefore(item, after ? over.nextSibling : over);
      }
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      clearInterval(scrollTimer);
      if (ghost) { ghost.remove(); item.classList.remove('placeholder'); document.body.classList.remove('sorting'); onDone($$(sel, container).map(el => el.dataset.id)); }
    };
    addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}

/* ---------- adding files ---------- */
function addFiles(list) {
  const files = [...list]; if (!files.length) return;
  const T = state.tool;
  if (!T) { state.pending.push(...files.map(f => ({ file: f, kind: kindOf(f) }))); renderSuggest(); return; }
  const ok = [], bad = [];
  files.forEach(f => (T.kinds.includes(kindOf(f)) ? ok : bad).push(f));
  if (bad.length) toast(`Skipped ${bad.length} file${bad.length > 1 ? 's' : ''} that ${T.name} can't use: ${bad.slice(0, 3).map(f => f.name).join(', ')}${bad.length > 3 ? '…' : ''}`);
  if (!ok.length) return;
  let use = ok;
  if (!T.multi) { if (ok.length > 1) toast(`${T.name} works on one file at a time, so only “${ok[0].name}” was added.`); use = [ok[0]]; state.items = []; state.pages = []; }
  const items = use.map(f => ({ id: 'f' + (++uid), file: f, name: f.name, size: f.size, kind: kindOf(f), rot: 0 }));
  state.items.push(...items);
  clearResults(); renderList();
  items.forEach(it => { metaQueue = metaQueue.then(() => loadMeta(it)).catch(() => {}); });
}
async function loadMeta(it) {
  try {
    if (it.kind === 'pdf') {
      const pdf = await pjs(it); it.pages = pdf.numPages;
      if (state.tool?.id === 'organize' && state.items.includes(it)) { await buildPages(it, pdf); return; }
      const page = await pdf.getPage(1);
      it.thumb = (await renderPage(page, null, 120)).toDataURL('image/jpeg', .8); page.cleanup();
    } else if (it.kind === 'image') {
      it.thumb = await imageThumb(it.file);
    }
  } catch (e) { it.err = /password/i.test((e && (e.name + e.message)) || '') ? 'locked' : 'bad'; }
  updateRow(it);
  if (state.tool?.dynamicHint) renderOpts();
  if (state.tool?.id === 'organize' && it.err) { toast(`Couldn't open “${it.name}”${it.err === 'locked' ? '. It is password-protected' : ''}.`, 'error'); renderList(); }
}
async function buildPages(it, pdf) {
  const mine = [];
  for (let i = 0; i < pdf.numPages; i++) mine.push({ id: `${it.id}:${i}`, itemId: it.id, idx: i, rot: 0, thumb: null });
  state.pages.push(...mine); renderList();
  for (const p of mine) {
    if (state.tool?.id !== 'organize' || !state.items.includes(it)) return;
    const page = await pdf.getPage(p.idx + 1);
    p.thumb = (await renderPage(page, null, 150)).toDataURL('image/jpeg', .75); page.cleanup();
    const img = $(`.pcard[data-id="${p.id}"] .pthumb`);
    if (img) img.innerHTML = `<img src="${p.thumb}" alt="Page ${p.idx + 1}" style="${rotStyle(p)}">`;
  }
}

/* ---------- drop zones ---------- */
const picker = () => $('#picker');
function wireDrop(el, T) {
  const open = () => { const p = picker(); p.accept = T ? acceptAttr(T) : ''; p.multiple = true; p.value = ''; p.click(); };
  el.onclick = open;
  el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
}
let dragDepth = 0;
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
addEventListener('dragenter', e => { if (!hasFiles(e) || document.body.classList.contains('sorting')) return; e.preventDefault(); dragDepth++; $('#veil').hidden = false; $('#veil div').textContent = state.tool ? `Drop to add to ${state.tool.name}` : 'Drop your files'; $('#drop')?.classList.add('over'); });
addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--dragDepth <= 0) { dragDepth = 0; $('#veil').hidden = true; $('#drop')?.classList.remove('over'); } });
addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth = 0; $('#veil').hidden = true; $('#drop')?.classList.remove('over'); addFiles(e.dataTransfer.files); });
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) addFiles(f); });

/* ---------- running a tool ---------- */
async function run() {
  const T = state.tool;
  const items = state.items.filter(it => it.err !== 'locked' || T.id === 'organize');
  if (!items.length) return toast('Add some files first.');
  if (T.min && items.length < T.min) return toast(`Add at least ${T.min} files to ${T.name.toLowerCase()}.`);
  const locked = state.items.filter(it => it.err === 'locked');
  if (locked.length) toast(`Skipping password-protected file${locked.length > 1 ? 's' : ''}: ${locked.map(i => i.name).join(', ')}`);
  busy(true, 'Getting started…');
  const t0 = performance.now();
  try {
    const P = async (f, msg) => { busyUpdate(f, msg); await tick(); };
    const out = await T.run(items, state.opts, P);
    if (!out || !out.length) throw new Error('Nothing was produced.');
    showResults(out, (performance.now() - t0) / 1000);
  } catch (e) {
    console.error(e); toast(friendly(e), 'error');
  } finally { busy(false); }
}
function friendly(e) {
  const m = (e && (e.message || String(e))) || 'Something went wrong';
  if (/password|encrypt/i.test(m)) return 'That PDF is password-protected. Remove the password first, then try again.';
  if (/Invalid PDF|No PDF header|Failed to parse/i.test(m)) return 'That file doesn’t look like a valid PDF.';
  return m;
}
const sub = (P, i, n) => (f, m) => P((i + Math.min(1, f)) / n, m);

/* ---------- results ---------- */
function clearResults() {
  state.results.forEach(r => URL.revokeObjectURL(r.url)); state.results = [];
  const b = $('#results'); if (b) b.innerHTML = '';
}
function uniqueNames(out) {
  const seen = {};
  out.forEach(r => { let n = r.name, i = 1; while (seen[n.toLowerCase()]) n = `${baseName(r.name)} (${++i}).${extOf(r.name)}`; seen[n.toLowerCase()] = 1; r.name = n; });
  return out;
}
function showResults(out, secs) {
  clearResults();
  state.results = uniqueNames(out).map(r => ({ ...r, url: URL.createObjectURL(r.blob) }));
  const R = state.results, T = state.tool;
  const notes = [...new Set(R.map(r => r.note).filter(Boolean))];
  const openable = n => /^(pdf|jpe?g|png|webp|txt|html|csv|json)$/.test(extOf(n));
  const nextTools = R.length === 1 ? TOOLS.filter(t => t !== T && t.kinds.includes(kindOf({ name: R[0].name, type: R[0].blob.type }))) : [];
  const canShare = !!(navigator.canShare && navigator.share) && R.every(r => { try { return navigator.canShare({ files: [new File([r.blob], r.name, { type: r.blob.type })] }); } catch { return false; } });
  $('#results').innerHTML = `<div class="results">
    <div class="res-head"><span class="ring"><span>${svg('check')}</span></span>
      <div><h2>${R.length === 1 ? 'Your file is ready' : `${R.length} files are ready`}</h2><p>${notes.length ? esc(notes.join(' ')) : `Finished in ${secs.toFixed(1)} s.`}</p></div>
      <div class="acts">${canShare ? `<button class="btn" id="shareAll">${svg('share')} Share</button>` : ''}${R.length > 1 ? `<button class="btn primary" id="zipAll">${svg('download')} Download all (ZIP)</button>` : `<a class="btn primary" href="${R[0].url}" download="${esc(R[0].name)}">${svg('download')} Download</a>`}</div></div>
    <ul class="res-list">${R.map(r => `<li><span class="ext" style="--ec:${KIND_COLOR[kindOf({ name: r.name, type: '' })]}">${esc(extOf(r.name))}</span>
      <span class="meta"><b title="${esc(r.name)}">${esc(r.name)}</b><small>${fmtSize(r.blob.size)}</small></span>
      <span class="acts">${openable(r.name) ? `<a class="btn sm" href="${r.url}" target="_blank" rel="noopener">Open</a>` : ''}<a class="btn sm" href="${r.url}" download="${esc(r.name)}">Save</a></span></li>`).join('')}</ul>
    ${nextTools.length ? `<div class="cont"><span>Use this file in:</span> ${nextTools.slice(0, 7).map(t => `<button class="btn sm" data-next="${t.id}">${esc(t.name)}</button>`).join('')}</div>` : ''}
  </div>`;
  const sh = $('#shareAll');
  if (sh) sh.onclick = () => navigator.share({ files: R.map(r => new File([r.blob], r.name, { type: r.blob.type })) }).catch(() => {});
  const z = $('#zipAll');
  if (z) z.onclick = async () => {
    busy(true, 'Making ZIP file…');
    try {
      const zip = new JSZip(); R.forEach(r => zip.file(r.name, r.blob));
      const blob = await zip.generateAsync({ type: 'blob' }, m => busyUpdate(m.percent / 100));
      saveBlob(blob, `papel-${T.id}.zip`);
    } finally { busy(false); }
  };
  $$('[data-next]').forEach(b => b.onclick = () => {
    pendingFiles = [new File([R[0].blob], R[0].name, { type: R[0].blob.type })];
    location.hash = b.dataset.next;
  });
  $('#results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function saveBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/* ---------- busy overlay & toasts ---------- */
function busy(on, msg) { $('#overlay').hidden = !on; if (on) busyUpdate(0, msg); }
function busyUpdate(f, msg) {
  if (msg) $('#busyMsg').textContent = msg;
  if (f != null) { const v = Math.max(0, Math.min(1, f)); $('#busyBar').style.width = Math.round(v * 100) + '%'; $('#ringVal').style.strokeDashoffset = 339.3 * (1 - v); $('#ringPct').textContent = Math.round(v * 100) + '%'; }
}
function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; t.setAttribute('role', 'status');
  $('#toasts').append(t); setTimeout(() => t.remove(), kind === 'error' ? 7000 : 4500);
}

/* =====================================================================
   Core helpers: PDFs, images, documents
   ===================================================================== */
const PAGE = { a4: [595.28, 841.89], letter: [612, 792], legal: [612, 1008] };
function pageDims(size, orient) { let [w, h] = PAGE[size] || PAGE.a4; if (orient === 'landscape') [w, h] = [h, w]; return [w, h]; }
const pdfBlob = bytes => new Blob([bytes], { type: 'application/pdf' });

const pdfEngine = new Promise(res => {
  const mainThread = () => { const s = document.createElement('script'); s.textContent = document.getElementById('pdfjs-worker').textContent; document.head.append(s); res('main'); };
  try {
    const w = new Worker(URL.createObjectURL(new Blob(['postMessage(1)'], { type: 'text/javascript' })));
    const t = setTimeout(() => { w.terminate(); mainThread(); }, 2500);
    w.onmessage = () => { clearTimeout(t); w.terminate(); res('worker'); };
    w.onerror = () => { clearTimeout(t); mainThread(); };
  } catch { mainThread(); }
});
function pjs(it) {
  if (!it._pj) it._pj = pdfEngine.then(() => it.file.arrayBuffer()).then(ab => pdfjsLib.getDocument({ data: new Uint8Array(ab), isEvalSupported: false }).promise);
  return it._pj;
}
async function renderPage(page, scale, fitWidth) {
  if (fitWidth) scale = fitWidth / page.getViewport({ scale: 1 }).width;
  const vp = page.getViewport({ scale });
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height));
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  return c;
}
const canvasBlob = (c, type, q) => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Could not encode image')), type, q));
const canvasBytes = async (c, type, q) => new Uint8Array(await (await canvasBlob(c, type, q)).arrayBuffer());

/* Load a PDF for page copying. Owner-locked PDFs (open, but "protected") are rebuilt from rendered pages. */
async function pdfLibDoc(it, P) {
  const bytes = await it.file.arrayBuffer();
  try { return await PDFDocument.load(bytes); }
  catch (e) {
    if (!/encrypt/i.test(e.message)) throw e;
    const pdf = await pjs(it); // throws if it needs a password to open
    const out = await PDFDocument.create();
    for (let i = 1; i <= pdf.numPages; i++) {
      P && await P(i / pdf.numPages, `Unlocking “${it.name}”, page ${i} of ${pdf.numPages}`);
      const page = await pdf.getPage(i), vp1 = page.getViewport({ scale: 1 });
      const img = await out.embedJpg(await canvasBytes(await renderPage(page, 2), 'image/jpeg', .9));
      out.addPage([vp1.width, vp1.height]).drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
      page.cleanup();
    }
    return out;
  }
}

function jpegOrientation(b) {
  if (b[0] !== 0xFF || b[1] !== 0xD8) return 0;
  let i = 2;
  while (i + 4 < b.length) {
    if (b[i] !== 0xFF) return 1;
    const m = b[i + 1], len = (b[i + 2] << 8) | b[i + 3];
    if (m === 0xE1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) {
      const t = i + 10, le = b[t] === 0x49;
      const r16 = o => le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1];
      const r32 = o => le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0 : ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
      const ifd = t + r32(t + 4), n = r16(ifd);
      for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; if (r16(e) === 0x0112) return r16(e + 8); }
      return 1;
    }
    if (m === 0xDA) break;
    i += 2 + len;
  }
  return 1;
}

const readDataURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
async function loadImg(file) {
  const img = new Image(); img.src = await readDataURL(file);
  try { await img.decode(); } catch { throw new Error(`Can't read image “${file.name}”. This browser may not support that format.`); }
  return img;
}
async function decodeImage(file) {
  if (window.createImageBitmap && extOf(file.name) !== 'svg' && file.type !== 'image/svg+xml') {
    try { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }); return { src: b, w: b.width, h: b.height }; } catch { }
  }
  const img = await loadImg(file); return { src: img, w: img.naturalWidth || 1200, h: img.naturalHeight || 1200 };
}
async function imageThumb(file) {
  const { src, w, h } = await decodeImage(file), s = Math.min(1, 160 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); src.close?.();
  return c.toDataURL('image/png');
}
/* Draw an image (with rotation, resizing and optional document filter) onto a canvas. */
async function imageToCanvas(it, { filter = 'none', maxSide = 0, scale = 1, bg = '#fff' } = {}) {
  const { src: img, w, h } = await decodeImage(it.file);
  let s = scale; if (maxSide && Math.max(w, h) * s > maxSide) s = maxSide / Math.max(w, h);
  const dw = Math.max(1, Math.round(w * s)), dh = Math.max(1, Math.round(h * s)), rot = ((it.rot || 0) % 360 + 360) % 360;
  const c = document.createElement('canvas'); c.width = rot % 180 ? dh : dw; c.height = rot % 180 ? dw : dh;
  const ctx = c.getContext('2d', { willReadFrequently: filter !== 'none' });
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(c.width / 2, c.height / 2); ctx.rotate(rot * Math.PI / 180); ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh); img.close?.();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (filter && filter !== 'none') docFilter(c, filter);
  return c;
}
/* Scanner-style cleanup: estimate the paper (background) brightness with a heavy blur,
   divide it out to remove shadows/colour casts, then boost contrast. */
function docFilter(c, mode) {
  const w = c.width, h = c.height, ctx = c.getContext('2d');
  let src = c, sw = w, sh = h;
  const target = Math.max(8, Math.round(Math.max(w, h) / 40));
  while (Math.max(sw, sh) / 2 >= target) {
    const nw = Math.max(1, sw >> 1), nh = Math.max(1, sh >> 1);
    const t = document.createElement('canvas'); t.width = nw; t.height = nh;
    const tc = t.getContext('2d'); tc.imageSmoothingQuality = 'high'; tc.drawImage(src, 0, 0, sw, sh, 0, 0, nw, nh);
    src = t; sw = nw; sh = nh;
  }
  const bgc = document.createElement('canvas'); bgc.width = w; bgc.height = h;
  const bctx = bgc.getContext('2d', { willReadFrequently: true }); bctx.imageSmoothingQuality = 'high'; bctx.drawImage(src, 0, 0, sw, sh, 0, 0, w, h);
  const im = ctx.getImageData(0, 0, w, h), d = im.data, bgd = bctx.getImageData(0, 0, w, h).data;
  const curve = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) curve[i] = Math.round(255 * Math.pow(i / 255, mode === 'enhance' ? 1.5 : 1.7));
  for (let i = 0; i < d.length; i += 4) {
    let r = clamp(d[i] / Math.max(24, bgd[i] * .94) * 255), g = clamp(d[i + 1] / Math.max(24, bgd[i + 1] * .94) * 255), b = clamp(d[i + 2] / Math.max(24, bgd[i + 2] * .94) * 255);
    if (mode === 'enhance') { d[i] = curve[r | 0]; d[i + 1] = curve[g | 0]; d[i + 2] = curve[b | 0]; continue; }
    const l = curve[(r * .299 + g * .587 + b * .114) | 0];
    const v = mode === 'bw' ? (l > 165 ? 255 : 0) : l;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(im, 0, 0);
}
const QUALITY = { original: { max: 0, q: .92 }, balanced: { max: 2400, q: .82 }, small: { max: 1600, q: .66 } };
/* Embed an image into a pdf-lib document; JPG/PNG are embedded untouched when possible. */
async function embedImage(doc, it, o) {
  const q = QUALITY[o.quality || 'original'];
  const ext = extOf(it.name), type = it.file.type;
  const isJpg = /^(jpe?g|jfif)$/.test(ext) || type === 'image/jpeg', isPng = ext === 'png' || type === 'image/png';
  if ((!o.filter || o.filter === 'none') && !it.rot && !q.max && (isJpg || isPng)) {
    const bytes = new Uint8Array(await it.file.arrayBuffer());
    try {
      if (isPng) { const img = await doc.embedPng(bytes); return { img, w: img.width, h: img.height }; }
      if (jpegOrientation(bytes) <= 1) { const img = await doc.embedJpg(bytes); return { img, w: img.width, h: img.height }; }
    } catch { /* fall through to canvas path */ }
  }
  const c = await imageToCanvas(it, { filter: o.filter, maxSide: q.max });
  const bw = o.filter === 'bw';
  const bytes = await canvasBytes(c, bw ? 'image/png' : 'image/jpeg', q.q);
  const img = bw ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
  return { img, w: c.width, h: c.height };
}
async function addImagePage(doc, it, o) {
  const { img, w, h } = await embedImage(doc, it, o);
  const m = +o.margin || 0;
  let pw, ph;
  if (o.size === 'fit') {
    let k = .75; const longest = Math.max(w, h) * k; if (longest > 2000) k *= 2000 / longest; if (Math.max(w, h) * k < 200) k = 200 / Math.max(w, h);
    pw = w * k + 2 * m; ph = h * k + 2 * m;
  } else {
    const orient = o.orient === 'auto' || !o.orient ? (w > h ? 'landscape' : 'portrait') : o.orient;
    [pw, ph] = pageDims(o.size, orient);
  }
  const s = Math.min((pw - 2 * m) / w, (ph - 2 * m) / h), dw = w * s, dh = h * s;
  doc.addPage([pw, ph]).drawImage(img, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
}

/* ---------- HTML → paginated PDF (used for Word, Excel, text) ---------- */
async function htmlToPdf(html, o, P, label) {
  const [pw, ph] = pageDims(o.size, o.orient), m = +o.margin || 0;
  const cw = (pw - 2 * m) * 4 / 3, chh = (ph - 2 * m) * 4 / 3;
  window.scrollTo(0, 0);
  const host = document.createElement('div'); host.className = 'render-host';
  const stage = document.createElement('div'); stage.className = 'render-doc ' + (o.docClass || '');
  stage.style.width = cw + 'px'; if (o.fontPt) stage.style.fontSize = o.fontPt + 'pt';
  stage.innerHTML = html; host.append(stage); document.body.append(host);
  try {
    await Promise.all($$('img', stage).map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    if (document.fonts) await document.fonts.ready;
    let W = cw;
    if (stage.scrollWidth > cw + 1) { W = stage.scrollWidth; stage.style.width = W + 'px'; }
    const H = W * chh / cw;
    const sr = stage.getBoundingClientRect(), top0 = sr.top, total = sr.height;
    // "atoms" = things a page break must not cut through (text lines, images, table rows)
    const atoms = [], range = document.createRange();
    const tw = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      if (!n.nodeValue.trim()) continue;
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.height > 0) atoms.push([r.top - top0, r.bottom - top0]);
    }
    $$('img,svg,canvas,hr,tr,video', stage).forEach(el => { const r = el.getBoundingClientRect(); if (r.height > 0) atoms.push([r.top - top0, r.bottom - top0]); });
    const forced = $$('.page-break', stage).map(el => el.getBoundingClientRect().top - top0);
    const cuts = [0];
    for (let start = 0; start < total - 1;) {
      const limit = start + H; let end;
      const f = forced.find(y => y > start + 1 && y <= limit);
      if (f !== undefined) end = f;
      else if (limit >= total) end = total;
      else {
        const near = atoms.filter(a => a[1] > start && a[0] < limit);
        const cands = [...new Set(near.map(a => Math.ceil(a[1] + 1)).filter(y => y > start + H * .25 && y <= limit))].sort((a, b) => b - a);
        end = cands.find(c => !near.some(a => a[0] < c - 1.5 && a[1] > c + 0.5)) ?? limit;
      }
      cuts.push(end); start = end;
    }
    const out = await PDFDocument.create();
    const n = cuts.length - 1;
    for (let i = 0; i < n; i++) {
      await P(i / n, `${label}: page ${i + 1} of ${n}`);
      const y0 = cuts[i], hh = Math.ceil(cuts[i + 1] - y0); if (hh < 2) continue;
      const canvas = await html2canvas(stage, { scale: 2, backgroundColor: '#ffffff', logging: false, x: sr.left + scrollX, y: top0 + scrollY + y0, width: Math.ceil(W), height: hh, windowWidth: Math.max(innerWidth, Math.ceil(W) + 40), scrollX: 0, scrollY: 0 });
      const img = await out.embedJpg(await canvasBytes(canvas, 'image/jpeg', .9));
      const dw = pw - 2 * m, dh = hh * dw / W;
      out.addPage([pw, ph]).drawImage(img, { x: m, y: ph - m - dh, width: dw, height: dh });
    }
    if (!out.getPageCount()) out.addPage([pw, ph]);
    return await out.save();
  } finally { host.remove(); }
}

/* ---------- text extraction from PDFs ---------- */
async function pageLines(page) {
  const tc = await page.getTextContent();
  const lines = [];
  for (const it of tc.items) {
    if (!it.str || !it.str.length) continue;
    const x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || it.height || 10;
    let line = lines.find(l => Math.abs(l.y - y) < Math.max(2, Math.min(l.h, h) * .5));
    if (!line) { line = { y, h, items: [] }; lines.push(line); }
    line.items.push({ x, w: it.width, s: it.str, h }); line.h = Math.max(line.h, h);
  }
  lines.sort((a, b) => b.y - a.y);
  return lines.map(l => {
    l.items.sort((a, b) => a.x - b.x);
    let text = '', end = null;
    for (const t of l.items) {
      if (text && end !== null && t.x - end > t.h * .2 && !/\s$/.test(text) && !/^\s/.test(t.s)) text += ' ';
      text += t.s; end = t.x + t.w;
    }
    return { text: text.replace(/\s+$/, ''), y: l.y, h: l.h };
  }).filter(l => l.text.trim());
}
function xesc(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
async function buildDocx(paras) {
  const run = t => `<w:r><w:t xml:space="preserve">${xesc(t)}</w:t></w:r>`;
  const body = paras.map(p => {
    if (p.pb) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    const st = p.style !== 'Normal' ? `<w:pPr><w:pStyle w:val="${p.style}"/></w:pPr>` : '';
    return `<w:p>${st}${p.lines.map(run).join('<w:r><w:br/></w:r>')}</w:p>`;
  }).join('');
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const zip = new JSZip();
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`);
  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  zip.file('word/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="34"/><w:szCs w:val="34"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="27"/><w:szCs w:val="27"/></w:rPr></w:style></w:styles>`);
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

async function readWorkbook(it) {
  const e = extOf(it.name);
  if (e === 'csv' || e === 'tsv') return XLSX.read(await it.file.text(), { type: 'string', raw: false, FS: e === 'tsv' ? '\t' : undefined });
  return XLSX.read(new Uint8Array(await it.file.arrayBuffer()), { type: 'array', cellDates: true });
}

/* =====================================================================
   Tool implementations — each returns [{name, blob, note?}]
   ===================================================================== */
async function tMerge(items, o, P) {
  const out = await PDFDocument.create(), n = items.length;
  const docSize = o.size === 'fit' ? 'a4' : o.size;
  for (let i = 0; i < n; i++) {
    const it = items[i], SP = sub(P, i, n);
    await P(i / n, `Adding “${it.name}” (${i + 1}/${n})`);
    if (it.kind === 'image') { await addImagePage(out, it, { size: o.size, orient: 'auto', margin: 0 }); continue; }
    let src;
    if (it.kind === 'pdf') src = await pdfLibDoc(it, SP);
    else {
      const bytes = it.kind === 'docx' ? await docxToPdf(it, { size: docSize, orient: 'portrait', margin: 54 }, SP)
        : it.kind === 'sheet' ? await sheetToPdf(it, { size: docSize, orient: 'landscape', margin: 28, grid: true }, SP)
        : await textToPdf(it, { size: docSize, orient: 'portrait', margin: 54, font: 'sans', fpt: 11 }, SP);
      src = await PDFDocument.load(bytes);
    }
    (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p));
  }
  await P(1, 'Saving…');
  return [{ name: 'merged.pdf', blob: pdfBlob(await out.save()), note: `${out.getPageCount()} pages from ${n} files.` }];
}

function parseRanges(s, n) {
  const out = [];
  for (const part of String(s).replace(/\s*[-–]\s*/g, '-').split(/[,;\s]+/).filter(Boolean)) {
    let a, b; const m = part.match(/^(\d*)-(\d*)$/);
    if (m) { a = m[1] ? +m[1] : 1; b = m[2] ? +m[2] : n; }
    else if (/^\d+$/.test(part)) a = b = +part;
    else throw new Error(`“${part}” isn't a page range. Use something like 1-3, 5, 8-10.`);
    if (a < 1 || b > n || a > b) throw new Error(`Pages “${part}” are outside this PDF (it has ${n} pages).`);
    out.push([a, b]);
  }
  if (!out.length) throw new Error('Type the pages you want, e.g. 1-3, 5, 8-10.');
  return out;
}
async function tSplit(items, o, P) {
  const it = items[0], src = await pdfLibDoc(it, P), n = src.getPageCount(), base = baseName(it.name);
  const make = async (idxs) => { const d = await PDFDocument.create(); (await d.copyPages(src, idxs)).forEach(p => d.addPage(p)); return pdfBlob(await d.save()); };
  const res = [];
  if (o.mode === 'each') {
    for (let i = 0; i < n; i++) { await P(i / n, `Page ${i + 1} of ${n}`); res.push({ name: `${base}-page-${pad(i + 1, String(n).length)}.pdf`, blob: await make([i]) }); }
  } else {
    const rs = parseRanges(o.ranges, n);
    if (o.mode === 'extract') {
      const idx = rs.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a - 1 + k));
      res.push({ name: `${base}-extracted.pdf`, blob: await make(idx), note: `${idx.length} pages extracted.` });
    } else {
      for (let i = 0; i < rs.length; i++) {
        const [a, b] = rs[i]; await P(i / rs.length, `Pages ${a}–${b}`);
        res.push({ name: `${base}-${a === b ? 'page-' + a : `pages-${a}-${b}`}.pdf`, blob: await make(Array.from({ length: b - a + 1 }, (_, k) => a - 1 + k)) });
      }
    }
  }
  return res;
}
async function tOrganize(items, o, P) {
  if (!state.pages.length) throw new Error('There are no pages left.');
  const out = await PDFDocument.create(), docs = {};
  for (let i = 0; i < state.pages.length; i++) {
    const pg = state.pages[i], it = state.items.find(x => x.id === pg.itemId);
    await P(i / state.pages.length, `Page ${i + 1} of ${state.pages.length}`);
    docs[it.id] = docs[it.id] || await pdfLibDoc(it);
    const [cp] = await out.copyPages(docs[it.id], [pg.idx]);
    cp.setRotation(degrees((((cp.getRotation().angle + pg.rot) % 360) + 360) % 360));
    out.addPage(cp);
  }
  return [{ name: `${baseName(state.items[0].name)}-organized.pdf`, blob: pdfBlob(await out.save()), note: `${state.pages.length} pages saved.` }];
}
async function tRotate(items, o, P) {
  const res = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i]; await P(i / items.length, `Rotating “${it.name}”`);
    const d = await pdfLibDoc(it, sub(P, i, items.length));
    d.getPages().forEach(p => p.setRotation(degrees((p.getRotation().angle + +o.angle) % 360)));
    res.push({ name: `${baseName(it.name)}-rotated.pdf`, blob: pdfBlob(await d.save()) });
  }
  return res;
}
async function tCompress(items, o, P) {
  const L = { recommended: [1.35, .62], strong: [1.05, .5], extreme: [.8, .38] }[o.level];
  const res = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i], SP = sub(P, i, items.length); let bytes;
    if (o.level === 'lossless') {
      await SP(.3, `Optimizing “${it.name}”`);
      bytes = await (await PDFDocument.load(await it.file.arrayBuffer(), { ignoreEncryption: false })).save({ useObjectStreams: true });
    } else {
      const pdf = await pjs(it), out = await PDFDocument.create();
      for (let p = 1; p <= pdf.numPages; p++) {
        await SP((p - 1) / pdf.numPages, `“${it.name}”, page ${p} of ${pdf.numPages}`);
        const page = await pdf.getPage(p), vp1 = page.getViewport({ scale: 1 });
        const c = await renderPage(page, L[0]);
        if (o.gray) { const ctx = c.getContext('2d'), im = ctx.getImageData(0, 0, c.width, c.height), d = im.data; for (let k = 0; k < d.length; k += 4) d[k] = d[k + 1] = d[k + 2] = d[k] * .299 + d[k + 1] * .587 + d[k + 2] * .114; ctx.putImageData(im, 0, 0); }
        const img = await out.embedJpg(await canvasBytes(c, 'image/jpeg', L[1]));
        out.addPage([vp1.width, vp1.height]).drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
        page.cleanup();
      }
      bytes = await out.save({ useObjectStreams: true });
    }
    const before = it.size, after = bytes.length;
    if (after >= before) res.push({ name: it.name, blob: it.file, note: `“${it.name}” could not be made smaller, so the original was kept.` });
    else res.push({ name: `${baseName(it.name)}-compressed.pdf`, blob: pdfBlob(bytes), note: `${items.length > 1 ? '' : `${fmtSize(before)} → ${fmtSize(after)} `}(${Math.round((1 - after / before) * 100)}% smaller).` });
  }
  if (res.length > 1) { const tb = items.reduce((a, b) => a + b.size, 0), ta = res.reduce((a, b) => a + b.blob.size, 0); res.forEach(r => r.note = `${fmtSize(tb)} → ${fmtSize(ta)} in total (${Math.max(0, Math.round((1 - ta / tb) * 100))}% smaller).`); }
  return res;
}
/* map a point given in "as displayed" page coordinates back to unrotated PDF user space */
function visualToUser(vx, vy, r, box) {
  const { x: x0, y: y0, width: w, height: h } = box;
  const [x, y] = r === 90 ? [w - vy, vx] : r === 180 ? [w - vx, h - vy] : r === 270 ? [vy, h - vx] : [vx, vy];
  return [x0 + x, y0 + y];
}
const pageRot = p => ((p.getRotation().angle % 360) + 360) % 360;
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
async function tWatermark(items, o, P) {
  const text = (o.text || '').trim(); if (!text) throw new Error('Type the watermark text first.');
  // render text to a PNG so any language/emoji works
  const px = o.wsize * 4, c = document.createElement('canvas'), ctx = c.getContext('2d');
  const font = `700 ${px}px "Helvetica Neue",Arial,"Segoe UI",sans-serif`; ctx.font = font;
  c.width = Math.ceil(ctx.measureText(text).width + px * .3); c.height = Math.ceil(px * 1.35);
  ctx.font = font; ctx.fillStyle = o.color; ctx.textBaseline = 'middle'; ctx.fillText(text, px * .15, c.height / 2);
  const png = await canvasBytes(c, 'image/png');
  const res = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i]; await P(i / items.length, `Stamping “${it.name}”`);
    const d = await pdfLibDoc(it, sub(P, i, items.length)), img = await d.embedPng(png);
    const iw = c.width / 4, ih = c.height / 4;
    for (const page of d.getPages()) {
      const box = page.getCropBox(), r = pageRot(page), th = (+o.angle + r) * Math.PI / 180;
      const centers = [];
      if (o.layout === 'tile') {
        // lay tiles out along the text direction so diagonal rows fill the whole page
        const a = +o.angle * Math.PI / 180, ux = Math.cos(a + r * Math.PI / 180), uy = Math.sin(a + r * Math.PI / 180);
        const D = Math.hypot(box.width, box.height), su = iw + Math.max(40, ih * 1.5), sv = ih * 3 + 30;
        const mx = box.x + box.width / 2, my = box.y + box.height / 2;
        for (let v = -D, row = 0; v <= D; v += sv, row++) for (let u = -D + (row % 2) * su / 2; u <= D; u += su) {
          const x = mx + u * ux - v * uy, y = my + u * uy + v * ux;
          if (x > box.x - iw / 2 && x < box.x + box.width + iw / 2 && y > box.y - iw / 2 && y < box.y + box.height + iw / 2) centers.push([x, y]);
        }
      } else centers.push([box.x + box.width / 2, box.y + box.height / 2]);
      for (const [cx, cy] of centers) page.drawImage(img, { x: cx - (iw / 2 * Math.cos(th) - ih / 2 * Math.sin(th)), y: cy - (iw / 2 * Math.sin(th) + ih / 2 * Math.cos(th)), width: iw, height: ih, rotate: degrees(+o.angle + r), opacity: o.opacity / 100 });
    }
    res.push({ name: `${baseName(it.name)}-watermarked.pdf`, blob: pdfBlob(await d.save()) });
  }
  return res;
}
async function tPageNum(items, o, P) {
  const res = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i]; await P(i / items.length, `Numbering “${it.name}”`);
    const d = await pdfLibDoc(it, sub(P, i, items.length)), font = await d.embedFont(StandardFonts.Helvetica), pages = d.getPages();
    const first = o.skipFirst ? 1 : 0, start = +o.start || 0, total = pages.length - first + start - 1, size = +o.fsize;
    pages.forEach((page, k) => {
      if (k < first) return;
      const label = o.fmt.replace('{n}', k - first + start).replace('{t}', total);
      const box = page.getCropBox(), r = pageRot(page), [vw, vh] = r % 180 ? [box.height, box.width] : [box.width, box.height];
      const tw = font.widthOfTextAtSize(label, size), m = Math.max(18, Math.min(vw, vh) * .045);
      const vx = o.pos[1] === 'l' ? m : o.pos[1] === 'r' ? vw - m - tw : (vw - tw) / 2;
      const vy = o.pos[0] === 't' ? vh - m - size * .75 : m;
      const [x, y] = visualToUser(vx, vy, r, box);
      page.drawText(label, { x, y, size, font, color: rgb(.15, .15, .15), rotate: degrees(r) });
    });
    res.push({ name: `${baseName(it.name)}-numbered.pdf`, blob: pdfBlob(await d.save()) });
  }
  return res;
}
async function tImg2Pdf(items, o, P) {
  const out = await PDFDocument.create();
  for (let i = 0; i < items.length; i++) { await P(i / items.length, `Adding image ${i + 1} of ${items.length}`); await addImagePage(out, items[i], o); }
  await P(1, 'Saving PDF…');
  const name = state.tool.id === 'scan' ? `scan-${new Date().toISOString().slice(0, 10)}.pdf` : items.length === 1 ? `${baseName(items[0].name)}.pdf` : 'images.pdf';
  return [{ name, blob: pdfBlob(await out.save()), note: `${items.length} page${items.length > 1 ? 's' : ''}.` }];
}
async function tWord(items, o, P) {
  const res = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i], base = baseName(it.name), SP = sub(P, i, items.length);
    await SP(0, `Reading “${it.name}”`);
    const ab = await it.file.arrayBuffer();
    if (o.out === 'txt') { const r = await mammoth.extractRawText({ arrayBuffer: ab }); res.push({ name: base + '.txt', blob: new Blob([r.value], { type: 'text/plain;charset=utf-8' }) }); continue; }
    const r = await mammoth.convertToHtml({ arrayBuffer: ab });
    if (o.out === 'html') {
      const css = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } }).map(r => r.cssText).filter(t => t.includes('.render-doc')).join('\n');
      res.push({ name: base + '.html', blob: new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(base)}</title><style>body{margin:0;background:#eee}.render-doc{max-width:760px;margin:30px auto;padding:56px 64px;box-shadow:0 2px 12px rgba(0,0,0,.15)}${css}</style></head><body><div class="render-doc">${r.value}</div></body></html>`], { type: 'text/html' }) });
      continue;
    }
    res.push({ name: base + '.pdf', blob: pdfBlob(await htmlToPdf(r.value || '<p></p>', { ...o, docClass: 'word' }, SP, it.name)) });
  }
  return res;
}
async function docxToPdf(it, o, P) {
  const r = await mammoth.convertToHtml({ arrayBuffer: await it.file.arrayBuffer() });
  return htmlToPdf(r.value || '<p></p>', { ...o, docClass: 'word' }, P, it.name);
}
async function sheetToPdf(it, o, P) {
  await P(0, `Reading “${it.name}”`);
  const wb = await readWorkbook(it); let html = '';
  for (const sn of wb.SheetNames) {
    const ws = wb.Sheets[sn]; if (!ws || !ws['!ref']) continue;
    const table = (XLSX.utils.sheet_to_html(ws, { header: '', footer: '' }).match(/<table[\s\S]*<\/table>/i) || [''])[0];
    html += `${html ? '<div class="page-break"></div>' : ''}${wb.SheetNames.length > 1 ? `<h2 class="sheet-title">${esc(sn)}</h2>` : ''}${table}`;
  }
  if (!html) throw new Error(`“${it.name}” has no data.`);
  return htmlToPdf(html, { ...o, docClass: 'sheet' + (o.grid ? ' gridlines' : '') }, P, it.name);
}
function scopeCss(css) { return `@scope (.render-doc) { ${css.replace(/(^|[\s,}])(html|body)(?=[\s,{.:#\[>])/gi, '$1:scope')} }`; }
async function textToPdf(it, o, P) {
  const lines = t => t.split(/\r?\n/).map(l => `<div class="tl">${esc(l) || '&nbsp;'}</div>`).join('');
  const e = extOf(it.name);
  let text = await it.file.text(), html, cls = 'font-' + o.font;
  if (e === 'md' || e === 'markdown') { html = marked.parse(text); cls = ''; }
  else if (e === 'html' || e === 'htm') {
    const doc = new DOMParser().parseFromString(text, 'text/html');
    doc.querySelectorAll('script,iframe,object,embed,link,meta,base,noscript').forEach(x => x.remove());
    const styles = [...doc.querySelectorAll('style')].map(s => { const t = s.textContent; s.remove(); return t; }).join('\n');
    html = (styles ? `<style>${scopeCss(styles)}</style>` : '') + doc.body.innerHTML; cls = '';
  } else if (e === 'json') {
    try { text = JSON.stringify(JSON.parse(text), null, 2); } catch { }
    html = lines(text); cls = 'font-mono';
  } else if (e === 'rtf') {
    html = lines(text.replace(/\\par[d]?/g, '\n').replace(/\{\*?\\[^{}]+}|[{}]|\\\n?[A-Za-z]+\n?(?:-?\d+)?[ ]?/g, '').trim());
  } else html = lines(text);
  return htmlToPdf(html, { ...o, docClass: cls, fontPt: cls ? o.fpt : 0 }, P, it.name);
}
async function tExcel2Pdf(items, o, P) {
  const res = [];
  for (let i = 0; i < items.length; i++) res.push({ name: baseName(items[i].name) + '.pdf', blob: pdfBlob(await sheetToPdf(items[i], o, sub(P, i, items.length))) });
  return res;
}
async function tText2Pdf(items, o, P) {
  const res = [];
  for (let i = 0; i < items.length; i++) res.push({ name: baseName(items[i].name) + '.pdf', blob: pdfBlob(await textToPdf(items[i], o, sub(P, i, items.length))) });
  return res;
}
async function tPdf2Img(items, o, P) {
  const res = [], fmt = o.fmt, mime = fmt === 'png' ? 'image/png' : 'image/jpeg', scale = +o.dpi / 72;
  for (let i = 0; i < items.length; i++) {
    const it = items[i], pdf = await pjs(it), n = pdf.numPages, SP = sub(P, i, items.length), base = baseName(it.name);
    for (let p = 1; p <= n; p++) {
      await SP((p - 1) / n, `“${it.name}”, page ${p} of ${n}`);
      const page = await pdf.getPage(p), c = await renderPage(page, scale);
      res.push({ name: n === 1 ? `${base}.${fmt}` : `${base}-page-${pad(p, Math.max(2, String(n).length))}.${fmt}`, blob: await canvasBlob(c, mime, .9) });
      page.cleanup(); c.width = c.height = 0;
    }
  }
  return res;
}
async function tPdf2Word(items, o, P) {
  const res = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i], pdf = await pjs(it), SP = sub(P, i, items.length), pages = [], sizes = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      await SP((p - 1) / pdf.numPages, `Reading “${it.name}”, page ${p} of ${pdf.numPages}`);
      const page = await pdf.getPage(p), ls = await pageLines(page); pages.push(ls); ls.forEach(l => sizes.push(l.h)); page.cleanup();
    }
    if (!sizes.length) throw new Error(`No text found in “${it.name}”. It looks like a scanned PDF (pictures of pages), so there is no text to copy.`);
    sizes.sort((a, b) => a - b); const med = sizes[sizes.length >> 1];
    const paras = [];
    pages.forEach((ls, pi) => {
      if (pi > 0 && o.pb) paras.push({ pb: true });
      let cur = null, prev = null;
      for (const l of ls) {
        const style = l.h >= med * 1.7 ? 'Heading1' : l.h >= med * 1.25 ? 'Heading2' : 'Normal';
        const gap = prev ? prev.y - l.y : 0;
        if (!cur || style !== cur.style || gap < 0 || gap > Math.max(prev.h, l.h) * 1.75) { cur = { style, lines: [l.text] }; paras.push(cur); }
        else if (o.layout === 'lines') cur.lines.push(l.text);
        else { const last = cur.lines.length - 1, t = cur.lines[last]; cur.lines[last] = /[A-Za-z]-$/.test(t) ? t.slice(0, -1) + l.text : t + ' ' + l.text; }
        prev = l;
      }
    });
    res.push({ name: baseName(it.name) + '.docx', blob: await buildDocx(paras) });
  }
  return res;
}
async function tPdf2Txt(items, o, P) {
  const res = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i], pdf = await pjs(it), SP = sub(P, i, items.length); let out = '', chars = 0;
    for (let p = 1; p <= pdf.numPages; p++) {
      await SP((p - 1) / pdf.numPages, `“${it.name}”, page ${p} of ${pdf.numPages}`);
      const page = await pdf.getPage(p), ls = await pageLines(page); page.cleanup();
      const t = ls.map(l => l.text).join('\n'); chars += t.length;
      out += (o.marks ? `${p > 1 ? '\n\n' : ''}----- Page ${p} -----\n` : p > 1 ? '\n\n' : '') + t;
    }
    res.push({ name: baseName(it.name) + '.txt', blob: new Blob([out], { type: 'text/plain;charset=utf-8' }), note: chars ? '' : `No text found in “${it.name}”. It may be a scanned PDF.` });
  }
  return res;
}
async function tImgConv(items, o, P) {
  const res = [], mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[o.fmt];
  const pct = /^\d+$/.test(o.resize) ? +o.resize / 100 : 1, maxSide = o.resize[0] === 'm' ? +o.resize.slice(1) : 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i]; await P(i / items.length, `Converting “${it.name}”`);
    const c = await imageToCanvas(it, { filter: o.filter, scale: pct, maxSide, bg: o.fmt === 'jpg' ? '#fff' : null });
    const blob = await canvasBlob(c, mime, o.q / 100);
    if (blob.type !== mime) throw new Error(`This browser can't save ${o.fmt.toUpperCase()} images. Try JPG or PNG.`);
    res.push({ name: `${baseName(it.name)}.${o.fmt}`, blob, note: `${c.width} × ${c.height} px` + (items.length > 1 ? ' (last image)' : '') });
  }
  if (res.length > 1) res.forEach(r => r.note = '');
  return res;
}
async function tSheetConv(items, o, P) {
  const res = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i], base = baseName(it.name); await P(i / items.length, `Converting “${it.name}”`);
    const wb = await readWorkbook(it);
    const sheets = wb.SheetNames.filter(n => wb.Sheets[n] && wb.Sheets[n]['!ref']);
    if (o.fmt === 'xlsx' || o.fmt === 'ods') {
      const type = o.fmt === 'xlsx' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/vnd.oasis.opendocument.spreadsheet';
      res.push({ name: `${base}.${o.fmt}`, blob: new Blob([XLSX.write(wb, { bookType: o.fmt, type: 'array' })], { type }) });
    } else if (o.fmt === 'csv') {
      sheets.forEach(sn => res.push({ name: sheets.length > 1 ? `${base} - ${sn}.csv` : `${base}.csv`, blob: new Blob(['﻿' + XLSX.utils.sheet_to_csv(wb.Sheets[sn])], { type: 'text/csv;charset=utf-8' }) }));
    } else if (o.fmt === 'json') {
      const obj = Object.fromEntries(sheets.map(sn => [sn, XLSX.utils.sheet_to_json(wb.Sheets[sn], { defval: '' })]));
      res.push({ name: `${base}.json`, blob: new Blob([JSON.stringify(sheets.length === 1 ? obj[sheets[0]] : obj, null, 2)], { type: 'application/json' }) });
    } else {
      const body = sheets.map(sn => `<h2>${esc(sn)}</h2>` + (XLSX.utils.sheet_to_html(wb.Sheets[sn], { header: '', footer: '' }).match(/<table[\s\S]*<\/table>/i) || [''])[0]).join('');
      res.push({ name: `${base}.html`, blob: new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(base)}</title><style>body{font:14px system-ui,sans-serif;margin:24px}table{border-collapse:collapse;margin-bottom:24px}td{border:1px solid #ccc;padding:4px 8px}</style></head><body>${body}</body></html>`], { type: 'text/html' }) });
    }
  }
  return res;
}

/* ---------- camera scanning ---------- */
async function openCamera() {
  const fallback = () => { const p = picker(); p.accept = 'image/*'; p.multiple = true; p.setAttribute('capture', 'environment'); p.value = ''; p.click(); setTimeout(() => p.removeAttribute('capture'), 500); };
  if (!navigator.mediaDevices?.getUserMedia) return fallback();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false }); }
  catch { toast('The camera is not available. Choose photos instead.'); return fallback(); }
  const m = document.createElement('div'); m.className = 'cam';
  m.innerHTML = `<video playsinline autoplay muted></video><div class="cam-bar"><button class="btn" id="camDone">Done</button><button class="shutter" id="shutter" aria-label="Take photo"></button><div class="cam-strip" id="camStrip"></div></div>`;
  document.body.append(m);
  const v = m.querySelector('video'); v.srcObject = stream;
  let n = 0;
  const close = () => { stream.getTracks().forEach(t => t.stop()); m.remove(); removeEventListener('keydown', key); };
  const snap = async () => {
    if (!v.videoWidth) return;
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
    const f = document.createElement('div'); f.className = 'flash'; document.body.append(f); setTimeout(() => f.remove(), 350);
    const blob = await canvasBlob(c, 'image/jpeg', .92); n++;
    addFiles([new File([blob], `scan-page-${pad(n, 2)}.jpg`, { type: 'image/jpeg' })]);
    const strip = m.querySelector('#camStrip'); strip.insertAdjacentHTML('afterbegin', `<img src="${URL.createObjectURL(blob)}" alt="">`); while (strip.children.length > 3) strip.lastChild.remove();
    m.querySelector('#camDone').textContent = `Done (${n})`;
  };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); snap(); } };
  addEventListener('keydown', key);
  m.querySelector('#shutter').onclick = snap;
  m.querySelector('#camDone').onclick = close;
}

/* ---------- installable web app ---------- */
if (window.PAPEL_WEB && 'serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  const ib = $('#installBtn'), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let promptEvt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEvt = e; ib.hidden = false; });
  addEventListener('appinstalled', () => { ib.hidden = true; toast('Papel is installed. Open it from your home screen.'); });
  if (ios && !standalone) ib.hidden = false;
  ib.onclick = async () => {
    if (promptEvt) { promptEvt.prompt(); await promptEvt.userChoice; promptEvt = null; ib.hidden = true; }
    else toast('In Safari, tap the Share button, then “Add to Home Screen”.');
  };
}

/* ---------- boot ---------- */
function isDark() { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
function syncThemeColor() { $$('meta[name=theme-color]').forEach(m => { m.content = isDark() ? '#0e1120' : '#eef1ff'; m.removeAttribute('media'); }); }
$('#themeBtn').onclick = () => {
  const t = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = t; syncThemeColor();
  try { localStorage.setItem('papel-theme', t); } catch { }
};
if (document.documentElement.dataset.theme) syncThemeColor();
$('#navPlus').onclick = () => ($('#drop') || picker()).click();
$$('[data-nav]').forEach(b => b.onclick = () => {
  const id = b.dataset.nav === 'home' ? '' : b.dataset.nav;
  if (location.hash.slice(1) === id) route(); else location.hash = id;
});
$('#picker').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
$('#homeLink').onclick = e => { e.preventDefault(); location.hash = ''; if (!location.hash) route(); };
route();
