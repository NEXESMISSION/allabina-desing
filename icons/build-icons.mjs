/*
  Al Labina icon set — single source of truth.
  Run:  node icons/build-icons.mjs
  It writes:
    icons/sprite.svg          all icons as <symbol id="i-…">
    icons/svg/<name>.svg      one standalone file per icon
  and injects the sprite into index.html and icons.html (between the icons:start / icons:end markers).

  Style rules: 24×24 grid, 2px padding, round caps and joins, stroke = currentColor (1.75 by default),
  plus ONE yellow accent shape per icon. In the body below:
    fill="ACC"    → a filled accent shape (drawn under the lines)
    stroke="ACC"  → an accent line
  CSS knobs on any parent:  color (lines), --ia (accent colour), --is (line weight).
*/
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const ACCENT = '#F6C324';

const ICONS = [
  /* ---------- مراحل الأشغال ---------- */
  { id: 'structure', group: 'phases', label: 'الهيكل', body: `
    <rect x="3.5" y="12.75" width="17" height="2.75" rx=".6" fill="ACC"/>
    <path d="M2.5 21h19"/>
    <rect x="3.5" y="6.5" width="17" height="2.75" rx=".6"/>
    <rect x="3.5" y="12.75" width="17" height="2.75" rx=".6"/>
    <path d="M6.5 9.25v3.5M17.5 9.25v3.5M6.5 15.5V21M12 15.5V21M17.5 15.5V21"/>
    <path d="M6.5 6.5v-3M17.5 6.5v-3"/>` },
  { id: 'equipment', group: 'phases', label: 'التجهيز', body: `
    <path fill="ACC" d="M6 7.5h12V10a6 6 0 0 1-12 0z"/>
    <path d="M9 3v4.5M15 3v4.5"/>
    <path d="M6 7.5h12V10a6 6 0 0 1-12 0z"/>
    <path d="M12 16v2.5a2.5 2.5 0 0 0 2.5 2.5h5"/>` },
  { id: 'finish', group: 'phases', label: 'التشطيب', body: `
    <rect x="13" y="13" width="8" height="8" rx="1.5" fill="ACC"/>
    <rect x="3" y="3" width="8" height="8" rx="1.5"/>
    <rect x="13" y="3" width="8" height="8" rx="1.5"/>
    <rect x="3" y="13" width="8" height="8" rx="1.5"/>
    <rect x="13" y="13" width="8" height="8" rx="1.5"/>
    <path d="M5.5 8.5l3-3"/>` },

  /* ---------- الحِرف ---------- */
  { id: 'foundation', group: 'trades', label: 'الأساسات', body: `
    <rect x="6" y="15" width="12" height="5" rx="1" fill="ACC"/>
    <rect x="6" y="15" width="12" height="5" rx="1"/>
    <path d="M10 15V4M14 15V4"/>
    <path d="M2.5 11.5H10M14 11.5h7.5"/>` },
  { id: 'wall', group: 'trades', label: 'الجدران', body: `
    <rect x="12.9" y="4.9" width="7.2" height="3.55" rx=".6" fill="ACC"/>
    <rect x="3" y="4" width="18" height="16" rx="1.5"/>
    <path d="M3 9.33h18M3 14.67h18M12 4v5.33M7.5 9.33v5.34M16.5 9.33v5.34M12 14.67V20"/>` },
  { id: 'plaster', group: 'trades', label: 'اللّيقة', body: `
    <path fill="ACC" d="M3.5 20.5 5 13.5l7-4.5 3 3-4.5 7z"/>
    <path d="M3.5 20.5 5 13.5l7-4.5 3 3-4.5 7z"/>
    <path d="M13.5 10.5 16 8"/>
    <path d="M16.5 7.5 19.5 4.5" stroke-width="3.2"/>` },
  { id: 'water', group: 'trades', label: 'الماء', body: `
    <path fill="ACC" d="M5.5 14.75a6.5 6.5 0 0 0 13 0c-1.1-.9-2.15-.9-3.25 0s-2.15.9-3.25 0-2.15-.9-3.25 0-2.15.9-3.25 0z"/>
    <path d="M12 3s-6.5 7-6.5 11.75a6.5 6.5 0 0 0 13 0C18.5 10 12 3 12 3z"/>` },
  { id: 'electric', group: 'trades', label: 'الكهرباء', body: `
    <path fill="ACC" d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z"/>
    <path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z"/>` },
  { id: 'floor', group: 'trades', label: 'الأرضيات', body: `
    <polygon fill="ACC" points="12,14.5 19.75,14.5 21.5,20 12,20"/>
    <polygon points="2.5,20 21.5,20 18,9 6,9"/>
    <path d="M12 9v11M4.25 14.5h15.5"/>` },
  { id: 'paint', group: 'trades', label: 'الدهن', body: `
    <rect x="3" y="3" width="14" height="5" rx="1.5" fill="ACC"/>
    <rect x="3" y="3" width="14" height="5" rx="1.5"/>
    <path d="M17 5.5h2.5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H11a1 1 0 0 0-1 1V13"/>
    <rect x="8.5" y="13" width="3" height="8" rx="1.2"/>` },
  { id: 'carpentry', group: 'trades', label: 'النجارة', body: `
    <rect x="8" y="6" width="8" height="5" rx=".8" fill="ACC"/>
    <rect x="5" y="2.5" width="14" height="19" rx="1.5"/>
    <rect x="8" y="6" width="8" height="5" rx=".8"/>
    <rect x="8" y="13.5" width="8" height="5" rx=".8"/>
    <path d="M17.4 12.25h.01" stroke-width="2.2"/>` },
  { id: 'sanitary', group: 'trades', label: 'الصحّي', body: `
    <path fill="ACC" d="M11 8h8l-1.2 2.8h-5.6z"/>
    <path d="M5 21V7.5A3.5 3.5 0 0 1 8.5 4h3A3.5 3.5 0 0 1 15 7.5V8"/>
    <path d="M11 8h8l-1.2 2.8h-5.6z"/>
    <path d="M12.5 14v1M15 14v1M17.5 14v1M13.75 17.5v1M16.25 17.5v1" stroke-width="2"/>` },

  /* ---------- الخدمة ---------- */
  { id: 'quote', group: 'service', label: 'الديفي', body: `
    <rect x="8" y="16.25" width="8" height="2.75" rx=".8" fill="ACC"/>
    <path d="M14 2.5H7a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-12z"/>
    <path d="M14 2.5v5h5"/>
    <path d="M8 11h7.5M8 13.75h4"/>` },
  { id: 'contract', group: 'service', label: 'العقد', body: `
    <circle cx="16.25" cy="17.25" r="2.75" fill="ACC"/>
    <rect x="4.5" y="2.5" width="15" height="19" rx="2"/>
    <path d="M8 7h8M8 10.5h8M8 14h4"/>
    <path d="M7.75 18.25c.7-1.1 1.4-1.1 2 0s1.3 1.1 2 0"/>
    <circle cx="16.25" cy="17.25" r="2.75"/>` },
  { id: 'calculator', group: 'service', label: 'تقدير الكلفة', body: `
    <rect x="7.5" y="5.5" width="9" height="4" rx="1" fill="ACC"/>
    <rect x="4.5" y="2.5" width="15" height="19" rx="2.5"/>
    <rect x="7.5" y="5.5" width="9" height="4" rx="1"/>
    <path d="M8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01" stroke-width="2.4"/>` },
  { id: 'helmet', group: 'service', label: 'مسؤول الورشة', body: `
    <rect x="2.5" y="15.25" width="19" height="3.75" rx="1.25" fill="ACC"/>
    <path d="M10 10.5V5.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/>
    <path d="M14 6.6a6.5 6.5 0 0 1 5.5 6.4v2.25"/>
    <path d="M4.5 15.25V13A6.5 6.5 0 0 1 10 6.6"/>
    <rect x="2.5" y="15.25" width="19" height="3.75" rx="1.25"/>` },
  { id: 'team', group: 'service', label: 'الفريق', body: `
    <circle cx="16.5" cy="8.5" r="2.75" fill="ACC"/>
    <circle cx="9" cy="8" r="3.25"/>
    <path d="M3 20a6 6 0 0 1 12 0"/>
    <circle cx="16.5" cy="8.5" r="2.75"/>
    <path d="M16.5 14a5 5 0 0 1 5 5"/>` },
  { id: 'palette', group: 'service', label: 'الكاتالوج', body: `
    <circle cx="7.5" cy="11.5" r="1.9" fill="ACC"/>
    <path d="M12 3a9 9 0 0 0 0 18c1.2 0 2-.8 2-1.8 0-1.4-1.2-1.8-1.2-3.1 0-1.2 1-2.1 2.2-2.1H18a3 3 0 0 0 3-3C21 6.5 17 3 12 3z"/>
    <circle cx="7.5" cy="11.5" r="1.9"/>
    <path d="M9.75 7.1h.01M14.25 6.6h.01M17.4 9.9h.01" stroke-width="2.4"/>` },
  { id: 'handshake', group: 'service', label: 'شريك تثق فيه', body: `
    <path fill="ACC" d="M12.3 8.5a3 3 0 0 1 3.32-.38l3.88 3.88a1 1 0 0 1 0 2.5l-5.5-.5-2.7-2.25z"/>
    <path d="m11 17 2 2a1 1 0 1 0 3-3"/>
    <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/>
    <path d="m21 3 1 11h-2"/>
    <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/>
    <path d="M3 4h8"/>` },
  { id: 'clock', group: 'service', label: 'احترام الآجال', body: `
    <path fill="ACC" d="M12 13V8a5 5 0 0 1 5 5z"/>
    <circle cx="12" cy="13" r="8"/>
    <path d="M12 9.5V13l2.5 1.5"/>
    <path d="M10 2.5h4M12 2.5V5M19 5.75l1.5-1.5"/>` },
  { id: 'shield', group: 'service', label: 'جودة مضمونة', body: `
    <path fill="ACC" d="M12 2.75 4.75 5.6v5.9c0 4.45 3.05 8.15 7.25 9.75z"/>
    <path d="M12 2.75 19.25 5.6v5.9c0 4.45-3.05 8.15-7.25 9.75-4.2-1.6-7.25-5.3-7.25-9.75V5.6z"/>
    <path d="m9 12 2.2 2.2 4-4.2"/>` },
  { id: 'chat', group: 'service', label: 'احكيلنا', body: `
    <rect x="7.5" y="7.25" width="6" height="2.75" rx=".8" fill="ACC"/>
    <path d="M6.5 3.5h11A2.5 2.5 0 0 1 20 6v7.5a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5V6a2.5 2.5 0 0 1 2.5-2.5z"/>
    <path d="M7.5 12.75h8"/>` },
  { id: 'key', group: 'service', label: 'التسليم', body: `
    <circle cx="8" cy="15.5" r="4.25" fill="ACC"/>
    <circle cx="8" cy="15.5" r="4.25"/>
    <path d="M11 12.5 19.5 4M15.5 8l2.5 2.5M18 5.5l2 2"/>` },

  /* ---------- المشاريع والموقع ---------- */
  { id: 'house', group: 'site', label: 'بناء دار', body: `
    <rect x="10" y="14" width="4" height="7" rx=".8" fill="ACC"/>
    <path d="M3 10.5 12 3l9 7.5"/>
    <path d="M5.5 9v12h13V9"/>
    <rect x="10" y="14" width="4" height="7" rx=".8"/>` },
  { id: 'apartment', group: 'site', label: 'عمارة', body: `
    <rect x="10" y="16.5" width="4" height="5" rx=".6" fill="ACC"/>
    <rect x="5" y="2.5" width="14" height="19" rx="1.5"/>
    <path d="M8.5 6.5h2M13.5 6.5h2M8.5 9.75h2M13.5 9.75h2M8.5 13h2M13.5 13h2"/>
    <path d="M10 21.5v-5h4v5M2.5 21.5h19"/>` },
  { id: 'shop', group: 'site', label: 'تهيئة محلّ', body: `
    <path fill="ACC" d="M3 8.5 4.5 4h15L21 8.5a2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0A2.25 2.25 0 0 1 3 8.5z"/>
    <path d="M3 8.5 4.5 4h15L21 8.5a2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0A2.25 2.25 0 0 1 3 8.5z"/>
    <path d="M4.5 11v10h15V11M10 21v-5h4v5"/>` },
  { id: 'blueprint', group: 'site', label: 'نماذج', body: `
    <path fill="ACC" d="M14 3h5a2 2 0 0 1 2 2v5h-7z"/>
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <path d="M3 10h7v11M10 14h11M14 3v7h7"/>
    <path d="M10 17.5a3.5 3.5 0 0 0 3.5-3.5"/>` },
  { id: 'architect', group: 'site', label: 'المعماريون', body: `
    <circle cx="12" cy="5" r="2.25" fill="ACC"/>
    <circle cx="12" cy="5" r="2.25"/>
    <path d="M11 7.1 6 20.5M13 7.1l5 13.4"/>
    <path d="M8 15a10 10 0 0 0 8 0"/>` },
  { id: 'bricks', group: 'site', label: 'لبنة بلبنة', body: `
    <rect x="8" y="5.5" width="8" height="5.5" rx="1.2" fill="ACC"/>
    <rect x="8" y="5.5" width="8" height="5.5" rx="1.2"/>
    <rect x="3" y="13" width="8" height="5.5" rx="1.2"/>
    <rect x="13" y="13" width="8" height="5.5" rx="1.2"/>` },
  { id: 'methods', group: 'site', label: 'طرق البناء', body: `
    <rect x="6" y="9.25" width="4.5" height="5.5" rx=".8" fill="ACC"/>
    <rect x="3" y="6.5" width="18" height="11" rx="1.5"/>
    <rect x="6" y="9.25" width="4.5" height="5.5" rx=".8"/>
    <rect x="13.5" y="9.25" width="4.5" height="5.5" rx=".8"/>` },
  { id: 'finance', group: 'site', label: 'التمويل', body: `
    <ellipse cx="8" cy="6.5" rx="5" ry="2.25" fill="ACC"/>
    <ellipse cx="8" cy="6.5" rx="5" ry="2.25"/>
    <path d="M3 6.5v5c0 1.25 2.25 2.25 5 2.25s5-1 5-2.25v-5"/>
    <path d="M3 11.5v5c0 1.25 2.25 2.25 5 2.25s5-1 5-2.25v-5"/>
    <path d="M18 20.5V8.5M15 11.5l3-3 3 3"/>` },
  { id: 'stages', group: 'site', label: 'مراحل البناء', body: `
    <path fill="ACC" d="M16.5 2.75h4.25l-1.25 1.6 1.25 1.6H16.5z"/>
    <path d="M3 20.5h4.5V16H12v-4.5h4.5V7H21"/>
    <path d="M16.5 7V2.5"/>
    <path d="M16.5 2.75h4.25l-1.25 1.6 1.25 1.6H16.5"/>` },
  { id: 'prices', group: 'site', label: 'مرصد الأسعار', body: `
    <rect x="12" y="8" width="3.25" height="10" rx=".8" fill="ACC"/>
    <path d="M3.5 3.5v17h17"/>
    <rect x="7" y="12" width="3.25" height="6" rx=".8"/>
    <rect x="12" y="8" width="3.25" height="10" rx=".8"/>
    <rect x="17" y="5" width="3.25" height="13" rx=".8"/>` },
  { id: 'directory', group: 'site', label: 'دليل الشركات', body: `
    <path fill="ACC" d="M13.5 2.5V9l2.25-1.6L18 9V2.5z"/>
    <path d="M5 19V5a2.5 2.5 0 0 1 2.5-2.5h12v14h-12A2.5 2.5 0 0 0 5 19a2.5 2.5 0 0 0 2.5 2.5h12v-5"/>
    <path d="M13.5 2.5V9l2.25-1.6L18 9V2.5"/>` },
  { id: 'trophy', group: 'site', label: 'قصص النجاح', body: `
    <path fill="ACC" d="M7 3.5h10V9a5 5 0 0 1-10 0z"/>
    <path d="M7 3.5h10V9a5 5 0 0 1-10 0z"/>
    <path d="M7 5.5H4.5v1.25A3.25 3.25 0 0 0 7.75 10M17 5.5h2.5v1.25A3.25 3.25 0 0 1 16.25 10"/>
    <path d="M12 14v3.5"/>
    <rect x="8" y="17.5" width="8" height="3.5" rx="1"/>` },
  { id: 'crane', group: 'site', label: 'الورشة', body: `
    <rect x="14.5" y="11" width="4" height="2.6" rx=".6" fill="ACC"/>
    <path d="M7.5 21V3.5M3.5 5.5h17M7.5 3.5 19 5.5M4.5 21h6M16.5 5.5V11"/>
    <rect x="3.5" y="5.5" width="2.5" height="2.5" rx=".5"/>
    <rect x="14.5" y="11" width="4" height="2.6" rx=".6"/>` },
  { id: 'mobile', group: 'site', label: 'التطبيق', body: `
    <rect x="8.5" y="5.5" width="7" height="9.5" rx="1" fill="ACC"/>
    <rect x="6" y="2.5" width="12" height="19" rx="2.5"/>
    <path d="M10.5 18.5h3"/>` },
  { id: 'upload', group: 'site', label: 'ابعثلنا مشروعك', body: `
    <circle cx="16.5" cy="16.5" r="4.25" fill="ACC"/>
    <path d="M12 21H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2H13l4.5 4.5V10"/>
    <path d="M13 3v4.5h4.5M8 10.5h5M8 13.5h2.5"/>
    <path d="M16.5 18.5v-4M14.75 16.25l1.75-1.75 1.75 1.75"/>` },
  { id: 'headset', group: 'service', label: 'فريق يتّصل بيك', body: `
    <rect x="3.5" y="12" width="4" height="6" rx="1.5" fill="ACC"/>
    <path d="M4 13v-1.5a8 8 0 0 1 16 0V13"/>
    <rect x="3.5" y="12" width="4" height="6" rx="1.5"/>
    <rect x="16.5" y="12" width="4" height="6" rx="1.5"/>
    <path d="M18.5 18v.5a3 3 0 0 1-3 3H13"/>` },
  { id: 'laptop', group: 'site', label: 'تابع ورشتك', body: `
    <path fill="ACC" d="M9 13.5 12 11l3 2.5V15H9z"/>
    <rect x="4.5" y="4.5" width="15" height="10.5" rx="1.5"/>
    <path d="M2.5 19.5h19l-1.5-4.5H4z"/>
    <path d="M9 15v-1.5L12 11l3 2.5V15"/>` },
  { id: 'tree', group: 'trades', label: 'حدائق', body: `
    <circle cx="12" cy="9" r="5.5" fill="ACC"/>
    <path d="M12 21.5V12M12 15l-3-2.5M12 13.5l2.5-2"/>
    <path d="M8.5 17.6A6.5 6.5 0 1 1 15.5 17.6"/>
    <path d="M8 21.5h8"/>` },
  { id: 'bulb', group: 'trades', label: 'إنارة', body: `
    <path fill="ACC" d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>
    <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>
    <path d="M9.5 19h5M10.5 21.5h3"/>` },
  { id: 'megaphone', group: 'site', label: 'أعلن معنا', body: `
    <path fill="ACC" d="M14.5 5v13l-6-3.5H5a1.5 1.5 0 0 1-1.5-1.5v-3A1.5 1.5 0 0 1 5 8.5h3.5z"/>
    <path d="M14.5 5v13l-6-3.5H5a1.5 1.5 0 0 1-1.5-1.5v-3A1.5 1.5 0 0 1 5 8.5h3.5z"/>
    <path d="M8 14.5 9.5 20h2.5l-1-4.4M18 9a3.5 3.5 0 0 1 0 5M20 6.5a7 7 0 0 1 0 10"/>` },

  /* ---------- التواصل والحساب ---------- */
  { id: 'phone', group: 'contact', label: 'التليفون', body: `
    <path stroke="ACC" d="M14.5 3.5a6 6 0 0 1 6 6M14.5 7.2a2.3 2.3 0 0 1 2.3 2.3"/>
    <path d="M8.2 3.6H6.4a2 2 0 0 0-2.1 2c.3 7.8 6.3 13.8 14.1 14.1a2 2 0 0 0 2.1-2.1l-.1-2.2a1.5 1.5 0 0 0-1.1-1.4l-2.6-.7a1.5 1.5 0 0 0-1.5.4l-1.4 1.4a11 11 0 0 1-5.3-5.3l1.4-1.4a1.5 1.5 0 0 0 .4-1.5l-.7-2.6a1.5 1.5 0 0 0-1.4-.7z"/>` },
  { id: 'mail', group: 'contact', label: 'الإيمايل', body: `
    <path fill="ACC" d="M4.2 5.6h15.6l.4 1.6L12 13 3.8 7.2z"/>
    <rect x="3" y="5" width="18" height="14" rx="2.5"/>
    <path d="m3.8 7.2 8.2 5.8 8.2-5.8"/>` },
  { id: 'pin', group: 'contact', label: 'العنوان', body: `
    <circle cx="12" cy="10" r="2.8" fill="ACC"/>
    <path d="M12 21.5s7-6 7-11.5a7 7 0 0 0-14 0c0 5.5 7 11.5 7 11.5z"/>
    <circle cx="12" cy="10" r="2.8"/>` },
  { id: 'globe', group: 'contact', label: 'اللغة', body: `
    <path fill="ACC" d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>
    <circle cx="12" cy="12" r="9"/>
    <path d="M3 12h18"/>
    <path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>` },
  { id: 'user', group: 'contact', label: 'حسابك', body: `
    <circle cx="12" cy="8" r="4" fill="ACC"/>
    <circle cx="12" cy="8" r="4"/>
    <path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>` },
  { id: 'login', group: 'contact', label: 'دخول', body: `
    <path d="M14 3.5h4a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-4"/>
    <path d="M3.5 12H14M10.5 8.5 14 12l-3.5 3.5"/>` },
  { id: 'facebook', group: 'contact', label: 'فيسبوك', body: `
    <path d="M15.5 3.5h-2.25A3.75 3.75 0 0 0 9.5 7.25V10H7v3.5h2.5v7H13v-7h2.6l.5-3.5H13V7.6c0-.6.5-1.1 1.1-1.1h1.4z"/>` },
  { id: 'instagram', group: 'contact', label: 'إنستغرام', body: `
    <circle cx="12" cy="12" r="3.75" fill="ACC"/>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5"/>
    <circle cx="12" cy="12" r="3.75"/>
    <path d="M17.1 6.9h.01" stroke-width="2.4"/>` },
  { id: 'tiktok', group: 'contact', label: 'تيك توك', body: `
    <circle cx="10.25" cy="14.75" r="3.25" fill="ACC"/>
    <path d="M13.5 3.5v11.25a3.25 3.25 0 1 1-3.25-3.25"/>
    <path d="M13.5 3.5c.4 2.7 2.4 4.6 5 4.8"/>` },

  /* ---------- الواجهة ---------- */
  { id: 'arrow', group: 'ui', label: 'سهم (قدّام)', body: `<path d="M19 12H5M11 6l-6 6 6 6"/>` },
  { id: 'arrow-up', group: 'ui', label: 'للفوق', body: `<path d="M12 19V5M6 11l6-6 6 6"/>` },
  { id: 'chev', group: 'ui', label: 'قائمة منسدلة', body: `<path d="m6 9 6 6 6-6"/>` },
  { id: 'menu', group: 'ui', label: 'القائمة', body: `
    <rect x="4" y="10.75" width="3.5" height="2.5" rx=".8" fill="ACC"/>
    <path d="M4 7h16M10.5 12h9.5M4 17h16"/>` },
  { id: 'close', group: 'ui', label: 'سكّر', body: `<path d="M18 6 6 18M6 6l12 12"/>` },
  { id: 'check', group: 'ui', label: 'تمّ', body: `<path d="m5 12.5 4.5 4.5L19 7.5"/>` },
  { id: 'plus', group: 'ui', label: 'زيد', body: `<path d="M12 5v14M5 12h14"/>` },
  { id: 'external', group: 'ui', label: 'رابط خارجي', body: `<path d="M14 4h6v6M20 4l-8.5 8.5M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>` },
  { id: 'search', group: 'ui', label: 'لوّج', body: `<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/>` },
];

const GROUPS = {
  phases: 'مراحل الأشغال',
  trades: 'الحِرف',
  service: 'الخدمة',
  site: 'المشاريع والموقع',
  contact: 'التواصل والحساب',
  ui: 'الواجهة',
};

/* ---------- builders ---------- */
const clean = (s) => s.replace(/\s*\n\s*/g, '');
const forSprite = (body) => clean(body)
  .replace(/fill="ACC"/g, `style="fill:var(--ia,${ACCENT});stroke:none"`)
  .replace(/stroke="ACC"/g, `style="stroke:var(--ia,${ACCENT})"`)
  .replace(/<(path|rect|circle|ellipse|line|polyline|polygon)\s/g, '<$1 pathLength="1" ');
const forFile = (body) => clean(body)
  .replace(/fill="ACC"/g, `fill="${ACCENT}" stroke="none"`)
  .replace(/stroke="ACC"/g, `stroke="${ACCENT}"`);

const symbol = (i) =>
  `<symbol id="i-${i.id}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" style="stroke-width:var(--is,1.75)">${forSprite(i.body)}</g></symbol>`;
const file = (i) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${forFile(i.body)}</svg>\n`;

const symbols = ICONS.map(symbol).join('\n  ');

/* sprite + one file per icon */
writeFileSync(join(here, 'sprite.svg'), `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n  ${symbols}\n</svg>\n`);
mkdirSync(join(here, 'svg'), { recursive: true });
ICONS.forEach((i) => writeFileSync(join(here, 'svg', `${i.id}.svg`), file(i)));

/* inject into pages */
const inject = (path, start, end, content) => {
  if (!existsSync(path)) return false;
  const html = readFileSync(path, 'utf8');
  const a = html.indexOf(start), b = html.indexOf(end);
  if (a < 0 || b < 0) return false;
  writeFileSync(path, html.slice(0, a + start.length) + '\n  ' + content + '\n  ' + html.slice(b));
  return true;
};
const meta = ICONS.map(({ id, label, group }) => ({ id, label, group }));
const results = [
  ['index.html', inject(join(root, 'index.html'), '<!-- icons:start -->', '<!-- icons:end -->', symbols)],
  ['icons.html', inject(join(root, 'icons.html'), '<!-- icons:start -->', '<!-- icons:end -->', symbols)],
  ['icons.html data', inject(join(root, 'icons.html'), '<!-- data:start -->', '<!-- data:end -->',
    `<script>window.LABINA_ICONS=${JSON.stringify(meta)};window.LABINA_GROUPS=${JSON.stringify(GROUPS)};</script>`)],
];
console.log(`${ICONS.length} icons → icons/sprite.svg, icons/svg/*.svg`);
results.forEach(([name, ok]) => console.log(`${ok ? '✓' : '·'} ${name}`));
