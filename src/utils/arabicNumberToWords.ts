/**
 * Converts a numeric Saudi Riyal amount (including halalas) into Arabic words (تفقيط).
 * Example: 1820.50 -> "ألف وثمانمائة وعشرون ريالاً وخمسون هللة"
 */

const ONES = [
  '',
  'واحد',
  'اثنان',
  'ثلاثة',
  'أربعة',
  'خمسة',
  'ستة',
  'سبعة',
  'ثمانية',
  'تسعة',
  'عشرة',
  'أحد عشر',
  'اثنا عشر',
  'ثلاثة عشر',
  'أربعة عشر',
  'خمسة عشر',
  'ستة عشر',
  'سبعة عشر',
  'ثمانية عشر',
  'تسعة عشر',
];

const TENS = [
  '',
  'عشرة',
  'عشرون',
  'ثلاثون',
  'أربعون',
  'خمسون',
  'ستون',
  'سبعون',
  'ثمانون',
  'تسعون',
];

const HUNDREDS = [
  '',
  'مائة',
  'مائتان',
  'ثلاثمائة',
  'أربعمائة',
  'خمسمائة',
  'ستمائة',
  'سبعمائة',
  'ثمانمائة',
  'تسعمائة',
];

function under1000ToWords(n: number): string {
  if (n <= 0) return '';
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;

  if (h > 0) parts.push(HUNDREDS[h]);

  if (rem > 0) {
    if (rem < 20) {
      parts.push(ONES[rem]);
    } else {
      const u = rem % 10;
      const t = Math.floor(rem / 10);
      if (u > 0) {
        parts.push(`${ONES[u]} و${TENS[t]}`);
      } else {
        parts.push(TENS[t]);
      }
    }
  }

  return parts.join(' و');
}

function intToArabicWords(num: number): string {
  if (num === 0) return 'صفر';
  const parts: string[] = [];

  const millions = Math.floor(num / 1_000_000);
  const thousands = Math.floor((num % 1_000_000) / 1_000);
  const rest = num % 1_000;

  if (millions > 0) {
    if (millions === 1) parts.push('مليون');
    else if (millions === 2) parts.push('مليونان');
    else if (millions >= 3 && millions <= 10) parts.push(`${under1000ToWords(millions)} ملايين`);
    else parts.push(`${under1000ToWords(millions)} مليون`);
  }

  if (thousands > 0) {
    if (thousands === 1) parts.push('ألف');
    else if (thousands === 2) parts.push('ألفان');
    else if (thousands >= 3 && thousands <= 10) parts.push(`${under1000ToWords(thousands)} آلاف`);
    else parts.push(`${under1000ToWords(thousands)} ألف`);
  }

  if (rest > 0) {
    parts.push(under1000ToWords(rest));
  }

  return parts.join(' و');
}

function riyalUnit(n: number): string {
  const mod100 = n % 100;
  if (n === 1) return 'ريال واحد';
  if (n === 2) return 'ريالان';
  if (mod100 >= 3 && mod100 <= 10) return 'ريالات';
  return 'ريال';
}

function halalaUnit(n: number): string {
  if (n === 1) return 'هللة واحدة';
  if (n === 2) return 'هللتان';
  if (n >= 3 && n <= 10) return 'هللات';
  return 'هللة';
}

export function amountToArabicWords(amount: number | string | null | undefined): string {
  const raw = typeof amount === 'string' ? parseFloat(amount) : Number(amount ?? 0);
  if (!isFinite(raw) || isNaN(raw)) return 'صفر ريال';

  const isNeg = raw < 0;
  const abs = Math.abs(raw);
  const totalHalalas = Math.round(abs * 100);
  const riyals = Math.floor(totalHalalas / 100);
  const halalas = totalHalalas % 100;

  const prefix = isNeg ? 'سالب ' : '';

  if (riyals === 0 && halalas === 0) return 'صفر ريال';

  let riyalPart = '';
  if (riyals === 1) riyalPart = 'ريال واحد';
  else if (riyals === 2) riyalPart = 'ريالان';
  else if (riyals > 2) riyalPart = `${intToArabicWords(riyals)} ${riyalUnit(riyals)}`;

  let halalaPart = '';
  if (halalas === 1) halalaPart = 'هللة واحدة';
  else if (halalas === 2) halalaPart = 'هللتان';
  else if (halalas > 2) halalaPart = `${under1000ToWords(halalas)} ${halalaUnit(halalas)}`;

  if (riyalPart && halalaPart) return `${prefix}${riyalPart} و${halalaPart}`;
  return `${prefix}${riyalPart || halalaPart}`;
}
