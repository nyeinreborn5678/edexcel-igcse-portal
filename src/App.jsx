import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen, FileText, Sparkles, User, LogOut, CheckCircle2, Circle,
  PlayCircle, ExternalLink, Search, ChevronLeft, Award, ShieldCheck,
  Send, Loader2, HelpCircle, Calculator, Zap, FlaskConical, Dna,
  Monitor, Briefcase, GraduationCap, Lightbulb, AlertCircle, Plus,
  UserPlus, BookPlus, X, Bell, Megaphone, ZoomIn, Image as ImageIcon
} from 'lucide-react';
import 'katex/dist/katex.min.css';
import FormattedTutorMessage from './components/FormattedTutorMessage';
import SlidesSection from './components/SlidesSection';

// Pre-configured Google Apps Script Web App Backend URL
const DEFAULT_SCRIPT_URL =
  import.meta.env.VITE_GAS_WEB_APP_URL ||
  'https://script.google.com/macros/s/AKfycbzzwKCUpI06spA86rLRU0JAg4jCX7vt7YGfm42UbRV5V59K-gnEjDywjmNSNrkPG3xk/exec';

const PROXY_ENDPOINT = '/api/proxy';

const SUBJECT_ICONS = {
  Calculator: Calculator,
  Zap: Zap,
  FlaskConical: FlaskConical,
  Dna: Dna,
  BookOpen: BookOpen,
  Monitor: Monitor,
  Briefcase: Briefcase
};

function getOrCreateDeviceId() {
  try {
    let existing = localStorage.getItem('edexcel_device_id');
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `DEV-${crypto.randomUUID()}`
        : `DEV-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('edexcel_device_id', generated);
    return generated;
  } catch {
    return `DEV-${Date.now().toString(36)}`;
  }
}

function resolveRenderableImageUrl(rawUrl = '') {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';

  const filePathMatch = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (filePathMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${filePathMatch[1]}=w1600`;
  }

  const queryIdMatch = clean.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (queryIdMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${queryIdMatch[1]}=w1600`;
  }

  return clean;
}

function getLessonFallbackImageUrl(lesson = {}) {
  const raw =
    lesson?.Image_URL ||
    lesson?.image_url ||
    lesson?.Diagram_URL ||
    lesson?.diagram_url ||
    lesson?.Lesson_Image_URL ||
    lesson?.Thumbnail_URL ||
    lesson?.thumbnail_url ||
    '';
  return resolveRenderableImageUrl(raw);
}

function toEmbedVideoUrl(rawUrl = '') {
  const url = String(rawUrl || '').trim();
  if (!url) return '';

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  if (ytMatch?.[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }

  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (driveMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }

  return '';
}

function normalizePhaseName(rawPhase = '') {
  const upper = String(rawPhase || '').trim().toUpperCase();
  if (upper.includes('THINK')) return 'THINK FIRST';
  if (upper.includes('QUIZ')) return 'QUIZ';
  if (upper.includes('RECAP') || upper.includes('TIP') || upper.includes('SUMMARY')) return 'RECAP';
  return 'LEARN';
}

function parseBooleanFlag(val) {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? '').trim().toLowerCase();
  return s === 'true' || s === 'yes' || s === '1' || s === 'show';
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

async function requestBackend(params, targetUrl = DEFAULT_SCRIPT_URL) {
  const cleanUrl = (targetUrl || DEFAULT_SCRIPT_URL).trim();
  if (!cleanUrl) {
    throw new Error('Backend Web App URL is missing.');
  }

  const deviceId = getOrCreateDeviceId();
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';

  try {
    const proxyRes = await fetchWithTimeout(PROXY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId,
        userAgent,
        ...params,
        webAppUrl: cleanUrl
      })
    });

    if (!proxyRes.ok) {
      throw new Error(`Proxy HTTP ${proxyRes.status}`);
    }

    const text = await proxyRes.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('Invalid JSON response from /api/proxy.');
    }
  } catch (err) {
    const detail =
      err?.name === 'AbortError'
        ? 'Request timed out.'
        : (err?.message || 'Network request failed.');
    throw new Error(detail);
  }
}

function toUnicodeSuperscript(str = '') {
  const map = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
    'a': 'ᵃ', 'b': 'ᵇ', 'c': 'ᶜ', 'd': 'ᵈ', 'e': 'ᵉ',
    'f': 'ᶠ', 'g': 'ᵍ', 'h': 'ʰ', 'i': 'ⁱ', 'j': 'ʲ',
    'k': 'ᵏ', 'l': 'ˡ', 'm': 'ᵐ', 'n': 'ⁿ', 'o': 'ᵒ',
    'p': 'ᵖ', 'r': 'ʳ', 's': 'ˢ', 't': 'ᵗ', 'u': 'ᵘ',
    'v': 'ᵛ', 'w': 'ʷ', 'x': 'ˣ', 'y': 'ʸ', 'z': 'ᶻ'
  };
  return String(str)
    .split('')
    .map((ch) => map[ch] || ch)
    .join('');
}

function restoreSheetFractionDates(val = '') {
  return String(val)
    .replace(
      /\b20\d{2}[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)?\b/g,
      (_, m, d) => `${Number(m)}/${Number(d)}`
    )
    .replace(
      /\b(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])\/20\d{2}\b/g,
      (_, m, d) => `${Number(m)}/${Number(d)}`
    );
}

function formatSummaryNotes(text = '') {
  return String(text)
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/(\S)\s+(\d+\.\s+)/g, '$1\n\n$2')
    .replace(/(\S)\s+•\s+/g, '$1\n\n• ')
    .replace(/(^|\n\n)\d+\.\s+/g, '$1• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
/*function formatChemistryText(text = '') {
  return String(text)
    // Units & concentration/enthalpy/rate expressions
    .replace(/mol\/dm3\b/g, 'mol/dm³')
    .replace(/g\/dm3\b/g, 'g/dm³')
    .replace(/kJ\/mol\b/g, 'kJ/mol')
    .replace(/J\/g\/°C\b/g, 'J/g/°C')
    .replace(/\bdm3\b/g, 'dm³')
    .replace(/\bcm3\b/g, 'cm³')
    .replace(/\bdm-3\b/g, 'dm⁻³')
    .replace(/\bcm-3\b/g, 'cm⁻³')
    .replace(/\bmol-1\b/g, 'mol⁻¹')

    // Common gases, oxides, acids & bases
    .replace(/\bCO2\b/g, 'CO₂')
    .replace(/\bSO2\b/g, 'SO₂')
    .replace(/\bSO3\b/g, 'SO₃')
    .replace(/\bNO2\b/g, 'NO₂')
    .replace(/\bN2O\b/g, 'N₂O')
    .replace(/\bNH3\b/g, 'NH₃')
    .replace(/\bH2O\b/g, 'H₂O')
    .replace(/\bH2O2\b/g, 'H₂O₂')
    .replace(/\bH2S\b/g, 'H₂S')
    .replace(/\bHCl\b/g, 'HCl')
    .replace(/\bHBr\b/g, 'HBr')
    .replace(/\bHI\b/g, 'HI')
    .replace(/\bHF\b/g, 'HF')
    .replace(/\bH2SO4\b/g, 'H₂SO₄')
    .replace(/\bHNO3\b/g, 'HNO₃')
    .replace(/\bH3PO4\b/g, 'H₃PO₄')
    .replace(/\bNaOH\b/g, 'NaOH')
    .replace(/\bKOH\b/g, 'KOH')
    .replace(/\bCa\(OH\)2\b/g, 'Ca(OH)₂')
    .replace(/\bBa\(OH\)2\b/g, 'Ba(OH)₂')

    // Common salts & ionic compounds
    .replace(/\bNaCl\b/g, 'NaCl')
    .replace(/\bKCl\b/g, 'KCl')
    .replace(/\bCaCO3\b/g, 'CaCO₃')
    .replace(/\bNa2CO3\b/g, 'Na₂CO₃')
    .replace(/\bNaHCO3\b/g, 'NaHCO₃')
    .replace(/\bCuSO4\b/g, 'CuSO₄')
    .replace(/\bFeSO4\b/g, 'FeSO₄')
    .replace(/\bFe2\(SO4\)3\b/g, 'Fe₂(SO₄)₃')
    .replace(/\bZnSO4\b/g, 'ZnSO₄')
    .replace(/\bMgSO4\b/g, 'MgSO₄')
    .replace(/\bBaSO4\b/g, 'BaSO₄')
    .replace(/\bAgNO3\b/g, 'AgNO₃')
    .replace(/\bPb\(NO3\)2\b/g, 'Pb(NO₃)₂')
    .replace(/\bCu\(NO3\)2\b/g, 'Cu(NO₃)₂')
    .replace(/\bCaCl2\b/g, 'CaCl₂')
    .replace(/\bMgCl2\b/g, 'MgCl₂')
    .replace(/\bAl2O3\b/g, 'Al₂O₃')
    .replace(/\bFe2O3\b/g, 'Fe₂O₃')
    .replace(/\bFe3O4\b/g, 'Fe₃O₄')
    .replace(/\bCuO\b/g, 'CuO')
    .replace(/\bZnO\b/g, 'ZnO')
    .replace(/\bMgO\b/g, 'MgO')
    .replace(/\bCaO\b/g, 'CaO')
    .replace(/\bSiO2\b/g, 'SiO₂')
    .replace(/\bNH4Cl\b/g, 'NH₄Cl')
    .replace(/\b\(NH4\)2SO4\b/g, '(NH₄)₂SO₄')
    .replace(/\bNH4NO3\b/g, 'NH₄NO₃')

    // Organic chemistry
    .replace(/\bCH4\b/g, 'CH₄')
    .replace(/\bC2H6\b/g, 'C₂H₆')
    .replace(/\bC3H8\b/g, 'C₃H₈')
    .replace(/\bC4H10\b/g, 'C₄H₁₀')
    .replace(/\bC2H4\b/g, 'C₂H₄')
    .replace(/\bC3H6\b/g, 'C₃H₆')
    .replace(/\bC4H8\b/g, 'C₄H₈')
    .replace(/\bCH3OH\b/g, 'CH₃OH')
    .replace(/\bC2H5OH\b/g, 'C₂H₅OH')
    .replace(/\bC3H7OH\b/g, 'C₃H₇OH')
    .replace(/\bCH3COOH\b/g, 'CH₃COOH')
    .replace(/\bHCOOH\b/g, 'HCOOH')
    .replace(/\bC2H5COOH\b/g, 'C₂H₅COOH')
    .replace(/\bCH3COOCH3\b/g, 'CH₃COOCH₃')
    .replace(/\bCH3COOC2H5\b/g, 'CH₃COOC₂H₅')
    .replace(/\bC6H12O6\b/g, 'C₆H₁₂O₆')

    // Common ions & polyatomic ions
    .replace(/\bNH4\+/g, 'NH₄⁺')
    .replace(/\bH3O\+/g, 'H₃O⁺')
    .replace(/\bOH-\b/g, 'OH⁻')
    .replace(/\bNO3-\b/g, 'NO₃⁻')
    .replace(/\bHCO3-\b/g, 'HCO₃⁻')
    .replace(/\bCO3\^?2-\b/g, 'CO₃²⁻')
    .replace(/\bSO4\^?2-\b/g, 'SO₄²⁻')
    .replace(/\bSO3\^?2-\b/g, 'SO₃²⁻')
    .replace(/\bPO4\^?3-\b/g, 'PO₄³⁻')
    .replace(/\bCr2O7\^?2-\b/g, 'Cr₂O₇²⁻')
    .replace(/\bMnO4-\b/g, 'MnO₄⁻')
    .replace(/\bFe2\+/g, 'Fe²⁺')
    .replace(/\bFe3\+/g, 'Fe³⁺')
    .replace(/\bCu2\+/g, 'Cu²⁺')
    .replace(/\bZn2\+/g, 'Zn²⁺')
    .replace(/\bMg2\+/g, 'Mg²⁺')
    .replace(/\bCa2\+/g, 'Ca²⁺')
    .replace(/\bBa2\+/g, 'Ba²⁺')
    .replace(/\bPb2\+/g, 'Pb²⁺')
    .replace(/\bAl3\+/g, 'Al³⁺')
    .replace(/\bAg\+/g, 'Ag⁺')
    .replace(/\bNa\+/g, 'Na⁺')
    .replace(/\bK\+/g, 'K⁺')
    .replace(/\bH\+/g, 'H⁺')
    .replace(/\bCl-\b/g, 'Cl⁻')
    .replace(/\bBr-\b/g, 'Br⁻')
    .replace(/\bI-\b/g, 'I⁻')
    .replace(/\bF-\b/g, 'F⁻')
    .replace(/\bO2-\b/g, 'O²⁻')
    .replace(/\bS2-\b/g, 'S²⁻')

    // Diatomic elements
    .replace(/\bH2\b/g, 'H₂')
    .replace(/\bN2\b/g, 'N₂')
    .replace(/\bO2\b/g, 'O₂')
    .replace(/\bO3\b/g, 'O₃')
    .replace(/\bF2\b/g, 'F₂')
    .replace(/\bCl2\b/g, 'Cl₂')
    .replace(/\bBr2\b/g, 'Br₂')
    .replace(/\bI2\b/g, 'I₂');
}*/
function formatChemistryText(text = '') {
  let out = String(text ?? '');
  if (!out) return '';

  // Normalize TeX/ASCII units & negative exponents before compound/ion replacement
  out = out
    .replace(/\bmol\s*\/\s*dm\s*\^?\s*3\b/gi, 'mol/dm³')
    .replace(/\bg\s*\/\s*dm\s*\^?\s*3\b/gi, 'g/dm³')
    .replace(/\bkJ\s*\/\s*mol\b/gi, 'kJ/mol')
    .replace(/\bJ\s*\/\s*g\s*\/\s*°?C\b/gi, 'J/g/°C')
    .replace(/\bdm\s*\^\s*\{?\s*-3\s*\}?\b|\bdm-3\b/gi, 'dm⁻³')
    .replace(/\bcm\s*\^\s*\{?\s*-3\s*\}?\b|\bcm-3\b/gi, 'cm⁻³')
    .replace(/\bmol\s*\^\s*\{?\s*-1\s*\}?\b|\bmol-1\b/gi, 'mol⁻¹')
    .replace(/\bdm\s*\^\s*\{?\s*3\s*\}?\b|\bdm3\b/gi, 'dm³')
    .replace(/\bcm\s*\^\s*\{?\s*3\s*\}?\b|\bcm3\b/gi, 'cm³');

  // Polyatomic & monatomic ions (handle ^2-, ^3+, 2+, - before plain formulas)
  const ionReplacements = [
    [/NH4\s*\^\s*\{?\s*\+\s*\}?|NH4\+(?![A-Za-z0-9])/g, 'NH₄⁺'],
    [/H3O\s*\^\s*\{?\s*\+\s*\}?|H3O\+(?![A-Za-z0-9])/g, 'H₃O⁺'],
    [/CO3\s*\^\s*\{?\s*2-\s*\}?|CO3\s*2-(?![A-Za-z0-9])/g, 'CO₃²⁻'],
    [/SO4\s*\^\s*\{?\s*2-\s*\}?|SO4\s*2-(?![A-Za-z0-9])/g, 'SO₄²⁻'],
    [/SO3\s*\^\s*\{?\s*2-\s*\}?|SO3\s*2-(?![A-Za-z0-9])/g, 'SO₃²⁻'],
    [/PO4\s*\^\s*\{?\s*3-\s*\}?|PO4\s*3-(?![A-Za-z0-9])/g, 'PO₄³⁻'],
    [/Cr2O7\s*\^\s*\{?\s*2-\s*\}?|Cr2O7\s*2-(?![A-Za-z0-9])/g, 'Cr₂O₇²⁻'],
    [/HCO3-|(?<![A-Za-z0-9])HCO3-(?![A-Za-z0-9])/g, 'HCO₃⁻'],
    [/NO3-|(?<![A-Za-z0-9])NO3-(?![A-Za-z0-9])/g, 'NO₃⁻'],
    [/MnO4-|(?<![A-Za-z0-9])MnO4-(?![A-Za-z0-9])/g, 'MnO₄⁻'],
    [/OH-(?![A-Za-z0-9])/g, 'OH⁻'],
    [
      /(Fe|Cu|Zn|Mg|Ca|Ba|Pb)\s*\^\s*\{?\s*2\+\s*\}?|\b(Fe|Cu|Zn|Mg|Ca|Ba|Pb)2\+(?![A-Za-z0-9])/g,
      (_, a, b) => `${a || b}²⁺`
    ],
    [
      /(Fe|Al)\s*\^\s*\{?\s*3\+\s*\}?|\b(Fe|Al)3\+(?![A-Za-z0-9])/g,
      (_, a, b) => `${a || b}³⁺`
    ],
    [
      /(Ag|Na|K|H)\s*\^\s*\{?\s*\+\s*\}?|\b(Ag|Na|K|H)\+(?![A-Za-z0-9])/g,
      (_, a, b) => `${a || b}⁺`
    ],
    [
      /(O|S)\s*\^\s*\{?\s*2-\s*\}?|\b(O|S)2-(?![A-Za-z0-9])/g,
      (_, a, b) => `${a || b}²⁻`
    ],
    [
      /(Cl|Br|I|F)\s*\^\s*\{?\s*-\s*\}?|\b(Cl|Br|I|F)-(?![A-Za-z0-9])/g,
      (_, a, b) => `${a || b}⁻`
    ]
  ];

  for (const [pattern, replacement] of ionReplacements) {
    out = out.replace(pattern, replacement);
  }

  // Neutral molecules, acids, bases, salts & organic formulas
  const compoundMap = [
    ['H2SO4', 'H₂SO₄'], ['HNO3', 'HNO₃'], ['H3PO4', 'H₃PO₄'],
    ['Ca(OH)2', 'Ca(OH)₂'], ['Ba(OH)2', 'Ba(OH)₂'], ['Fe2(SO4)3', 'Fe₂(SO₄)₃'],
    ['(NH4)2SO4', '(NH₄)₂SO₄'], ['NH4NO3', 'NH₄NO₃'], ['NH4Cl', 'NH₄Cl'],
    ['CaCO3', 'CaCO₃'], ['Na2CO3', 'Na₂CO₃'], ['NaHCO3', 'NaHCO₃'],
    ['CuSO4', 'CuSO₄'], ['FeSO4', 'FeSO₄'], ['ZnSO4', 'ZnSO₄'],
    ['MgSO4', 'MgSO₄'], ['BaSO4', 'BaSO₄'], ['AgNO3', 'AgNO₃'],
    ['Pb(NO3)2', 'Pb(NO₃)₂'], ['Cu(NO3)2', 'Cu(NO₃)₂'], ['CaCl2', 'CaCl₂'],
    ['MgCl2', 'MgCl₂'], ['Al2O3', 'Al₂O₃'], ['Fe2O3', 'Fe₂O₃'],
    ['Fe3O4', 'Fe₃O₄'], ['SiO2', 'SiO₂'], ['H2O2', 'H₂O₂'],
    ['CH3COOC2H5', 'CH₃COOC₂H₅'], ['CH3COOCH3', 'CH₃COOCH₃'],
    ['C2H5COOH', 'C₂H₅COOH'], ['CH3COOH', 'CH₃COOH'], ['C6H12O6', 'C₆H₁₂O₆'],
    ['C2H5OH', 'C₂H₅OH'], ['CH3OH', 'CH₃OH'], ['C3H7OH', 'C₃H₇OH'],
    ['C4H10', 'C₄H₁₀'], ['C3H8', 'C₃H₈'], ['C2H6', 'C₂H₆'],
    ['C4H8', 'C₄H₈'], ['C3H6', 'C₃H₆'], ['C2H4', 'C₂H₄'],
    ['CO2', 'CO₂'], ['SO2', 'SO₂'], ['SO3', 'SO₃'], ['NO2', 'NO₂'],
    ['N2O', 'N₂O'], ['NH3', 'NH₃'], ['H2O', 'H₂O'], ['H2S', 'H₂S'],
    ['CH4', 'CH₄'], ['HCOOH', 'HCOOH'], ['NaOH', 'NaOH'], ['KOH', 'KOH'],
    ['CuO', 'CuO'], ['ZnO', 'ZnO'], ['MgO', 'MgO'], ['CaO', 'CaO'],
    ['HCl', 'HCl'], ['HBr', 'HBr'], ['HI', 'HI'], ['HF', 'HF'],
    ['H2', 'H₂'], ['N2', 'N₂'], ['O2', 'O₂'], ['O3', 'O₃'],
    ['F2', 'F₂'], ['Cl2', 'Cl₂'], ['Br2', 'Br₂'], ['I2', 'I₂']
  ];

  for (const [plain, sub] of compoundMap) {
    const escaped = plain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`, 'g'), sub);
  }

  return out;
}
/*
function prepareMathContent(text = '') {
  let out = formatChemistryText(formatSummaryNotes(restoreSheetFractionDates(text)));
  if (!out) return '';

  // Remove stray \left / \right tokens so KaTeX never fails on unpaired delimiters
  out = out.replace(/\\(?:left|right)/g, '');

  // Normalize common TeX operators inside plain sheet text so KaTeX/renderer stays consistent
  out = out
    .replace(/\\times\b/g, ' × ')
    .replace(/\\div\b/g, ' ÷ ')
    .replace(/\\pm\b/g, ' ± ')
    .replace(/\\mp\b/g, ' ∓ ')
    .replace(/\\neq\b/g, ' ≠ ')
    .replace(/\\le\b/g, ' ≤ ')
    .replace(/\\ge\b/g, ' ≥ ')
    .replace(/\\rightarrow\b|\\to\b/g, ' → ')
    .replace(/\\cdot\b/g, '·');

  // Fix any '^' that was already turned into '∩' in powers/indices
  out = out.replace(
    /([A-Za-z0-9]+|\([^()]+\))\s*∩\s*(\{[^}]+\}|\([^()]+\)|-?[A-Za-z0-9]+)/g,
    '$1^$2'
  );

  // Convert nth root expressions
  out = out.replace(
    /\(?\s*(\d+|[a-z])th\s+root\s+of\s+([^()]+?)\s*\)?\s*\^\s*(\{[^}]+\}|\([^()]+\)|-?\d+|[A-Za-z0-9]+)/gi,
    (_, n, inner, pow) => {
      const cleanPow = String(pow).replace(/^\(|\)$|^\{|\}$/g, '');
      return `$\\sqrt[${n}]{${inner.trim()}}^{${cleanPow}}$`;
    }
  );
  out = out.replace(
    /\b(\d+|[a-z])th\s+root\s+of\s+([A-Za-z0-9]+)/gi,
    (_, n, inner) => `$\\sqrt[${n}]{${inner}}$`
  );

  const segments = out.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);
  return segments
    .map((seg) => {
      if (!seg) return seg;

      // Keep explicit LaTeX segments intact (only fix accidental \cap in powers)
      if (seg.startsWith('$')) {
        return seg.replace(/\\cap\s*(\{[^}]+\}|\w+)/g, '^$1');
      }

      let s = seg;

      const mathTokens = [];
      const stashMath = (latex) => {
        const idx = mathTokens.length;
        mathTokens.push(latex);
        return `@@MATH${idx}@@`;
      };

      const unwrapExp = (exp = '') =>
        String(exp)
          .replace(/^\(|\)$|^\{|\}$/g, '')
          .replace(/\$/g, '')
          .trim();

      // Convert \frac{a}{b} outside $...$ into inline KaTeX
      s = s.replace(
        /\\frac\{([^{}]+)\}\{([^{}]+)\}/g,
        (_, num, den) => stashMath(`$\\frac{${num.trim()}}{${den.trim()}}$`)
      );

      // 1. Nested powers like (a^m)^n
      s = s.replace(
        /\(([A-Za-z0-9]+)\s*\^\s*(\{[^}]+\}|\([^()]+\)|-?[A-Za-z0-9]+)\)\s*\^\s*(\{[^}]+\}|\([^()]+\)|-?[A-Za-z0-9]+)/g,
        (_, base, innerExp, outerExp) =>
          stashMath(`$(${base.replace(/\$/g, '')}^{${unwrapExp(innerExp)}})^{${unwrapExp(outerExp)}}$`)
      );

      // 2. Parenthesized exponents like a^(m+n), (ab)^(1/2)
      s = s.replace(
        /([A-Za-z0-9]+|\([^()]+\))\s*\^\s*\(([^()]+)\)/g,
        (_, base, exp) => stashMath(`$${base.replace(/\$/g, '')}^{${unwrapExp(exp)}}$`)
      );

      // 3. Braced or unbraced exponents like a^{m+n}, a^2, 10^n
      s = s.replace(
        /([A-Za-z0-9]+|\([^()]+\))\s*\^\s*(\{[^}]+\}|-?[A-Za-z0-9]+)/g,
        (_, base, exp) => stashMath(`$${base.replace(/\$/g, '')}^{${unwrapExp(exp)}}$`)
      );

      // Set notation
      s = s.replace(/\b([a-zA-Z0-9]+)\s+in\s+([A-Z][A-Za-z0-9]*)\b/g, (m, left, right) =>
        /^(is|are|was|were|be|been|being|am)$/i.test(left) ? m : `${left} ∈ ${right}`
      );
      s = s.replace(/\b([A-Za-z0-9]+)\s+subset\s+([A-Za-z0-9]+)\b/g, '$1 ⊂ $2');
      s = s.replace(/\b([A-Z][A-Za-z0-9]*)\s*\^\s*([A-Z][A-Za-z0-9]*)\b/g, '$1 ∩ $2');
      s = s.replace(/\b([A-Za-z0-9]+)\s+U\s+([A-Za-z0-9]+)\b/g, '$1 ∪ $2');
      s = s.replace(/\(A\s*∪\s*B\s*∪\s*C\)'/g, '(A ∪ B ∪ C)′');
      s = s.replace(/\(A\s*∪\s*B\)'/g, '(A ∪ B)′');
      s = s.replace(/\(A\s*∩\s*B\)'/g, '(A ∩ B)′');
      s = s.replace(/\b([A-Za-z0-9]+)'(?=\s|[),.;]|$)/g, '$1′');
      s = s.replace(/empty set\s*=\s*\{\}\s*or\s*null/gi, 'empty set = ∅');

      // Math symbols & expressions
      s = s.replace(/\bpi\b/gi, 'π');
      s = s.replace(/\bdeg\b/gi, '°');
      s = s.replace(/\bsqrt\(([^)]+)\)/gi, (_, inner) =>
        stashMath(`$\\sqrt{${inner.replace(/\$/g, '').replace(/([a-zA-Z0-9])\*([a-zA-Z0-9])/g, '$1 \\cdot $2')}}$`)
      );
      s = s.replace(/\+\/-/g, '±');
      s = s.replace(/-\/\+/g, '∓');
      s = s.replace(/\!=|=<>/g, '≠');
      s = s.replace(/<=/g, '≤');
      s = s.replace(/>=/g, '≥');
      s = s.replace(/->/g, '→');

      // Multiplication 'x' between expressions/numbers/variables
      s = s.replace(
        /([A-Za-z0-9)′])\s+x\s+([A-Za-z0-9($])/g,
        '$1 × $2'
      );
      s = s.replace(/\b([a-zA-Z0-9]+)\*([a-zA-Z0-9(])/g, '$1·$2');

      // Greek
      s = s.replace(/\bDelta\s*([A-Za-z]+)/g, (_, sym) => stashMath(`$\\Delta ${sym}$`));
      s = s.replace(/Δ/g, () => stashMath('$\\Delta$'));
      s = s.replace(/\btheta\b/g, () => stashMath('$\\theta$'));
      s = s.replace(/\blambda\b/g, () => stashMath('$\\lambda$'));
      s = s.replace(/\bmu\b/g, () => stashMath('$\\mu$'));
      s = s.replace(/\bohm\b/gi, () => stashMath('$\\Omega$'));

      s = s.replace(/@@MATH(\d+)@@/g, (_, idx) => mathTokens[Number(idx)] || '');

      s = s.replace(/\$\s*\$/g, ' ');
      return s;
    })
    .join('');
}*/
function prepareMathContent(text = '') {
  let out = formatSummaryNotes(restoreSheetFractionDates(text));
  if (!out) return '';

  // Stash currency amounts like $5 or $12.50 before splitting on $ / $$ delimiters
  const currencyTokens = [];
  out = out.replace(/(?<![A-Za-z0-9$])\$(\d+(?:\.\d+)?)(?![A-Za-z0-9$])/g, (m) => {
    const idx = currencyTokens.length;
    currencyTokens.push(m);
    return `@@CURR${idx}@@`;
  });

  // Remove stray \left / \right tokens so KaTeX never fails on unpaired delimiters
  out = out.replace(/\\(?:left|right)/g, '');

  // Fix any '^' that was already turned into '∩' in powers/indices
  out = out.replace(
    /([A-Za-z0-9]+|\([^()]+\))\s*∩\s*(\{[^}]+\}|\([^()]+\)|-?[A-Za-z0-9]+)/g,
    '$1^$2'
  );

  // Convert nth root expressions
  out = out.replace(
    /\(?\s*(\d+|[a-z])th\s+root\s+of\s+([^()]+?)\s*\)?\s*\^\s*(\{[^}]+\}|\([^()]+\)|-?\d+|[A-Za-z0-9]+)/gi,
    (_, n, inner, pow) => {
      const cleanPow = String(pow).replace(/^\(|\)$|^\{|\}$/g, '');
      return `$\\sqrt[${n}]{${inner.trim()}}^{${cleanPow}}$`;
    }
  );
  out = out.replace(
    /\b(\d+|[a-z])th\s+root\s+of\s+([A-Za-z0-9]+)/gi,
    (_, n, inner) => `$\\sqrt[${n}]{${inner}}$`
  );

  const segments = out.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);
  const rendered = segments
    .map((seg) => {
      if (!seg) return '';

      // Preserve explicit LaTeX segments for KaTeX; only fix accidental \cap in powers
      if (seg.startsWith('$$') && seg.endsWith('$$')) {
        const inner = seg
          .slice(2, -2)
          .replace(/\\cap\s*(\{[^}]+\}|\w+)/g, '^$1')
          .trim();
        return `\n\n$$${inner}$$\n\n`;
      }
      if (seg.startsWith('$') && seg.endsWith('$')) {
        const inner = seg
          .slice(1, -1)
          .replace(/\\cap\s*(\{[^}]+\}|\w+)/g, '^$1')
          .trim();
        return `$${inner}$`;
      }

      let s = formatChemistryText(seg)
        .replace(/\\times\b/g, ' × ')
        .replace(/\\div\b/g, ' ÷ ')
        .replace(/\\pm\b/g, ' ± ')
        .replace(/\\mp\b/g, ' ∓ ')
        .replace(/\\neq\b/g, ' ≠ ')
        .replace(/\\le\b/g, ' ≤ ')
        .replace(/\\ge\b/g, ' ≥ ')
        .replace(/\\rightarrow\b|\\to\b/g, ' → ')
        .replace(/\\cdot\b/g, '·');

      const mathTokens = [];
      const stashMath = (latex) => {
        const idx = mathTokens.length;
        mathTokens.push(latex);
        return `@@MATH${idx}@@`;
      };

      const unwrapExp = (exp = '') =>
        String(exp)
          .replace(/^\(|\)$|^\{|\}$/g, '')
          .replace(/\$/g, '')
          .trim();

      // Convert \frac{a}{b} outside $...$ into inline KaTeX
      s = s.replace(
        /\\frac\{([^{}]+)\}\{([^{}]+)\}/g,
        (_, num, den) => stashMath(`$\\frac{${num.trim()}}{${den.trim()}}$`)
      );

      // 1. Nested powers like (a^m)^n
      s = s.replace(
        /\(([A-Za-z0-9]+)\s*\^\s*(\{[^}]+\}|\([^()]+\)|-?[A-Za-z0-9]+)\)\s*\^\s*(\{[^}]+\}|\([^()]+\)|-?[A-Za-z0-9]+)/g,
        (_, base, innerExp, outerExp) =>
          stashMath(
            `$(${base.replace(/\$/g, '')}^{${unwrapExp(innerExp)}})^{${unwrapExp(outerExp)}}$`
          )
      );

      // 2. Parenthesized exponents like a^(m+n), (ab)^(1/2)
      s = s.replace(
        /([A-Za-z0-9]+|\([^()]+\))\s*\^\s*\(([^()]+)\)/g,
        (_, base, exp) => stashMath(`$${base.replace(/\$/g, '')}^{${unwrapExp(exp)}}$`)
      );

      // 3. Braced or unbraced exponents like a^{m+n}, a^2, 10^n
      s = s.replace(
        /([A-Za-z0-9]+|\([^()]+\))\s*\^\s*(\{[^}]+\}|-?[A-Za-z0-9]+)/g,
        (_, base, exp) => stashMath(`$${base.replace(/\$/g, '')}^{${unwrapExp(exp)}}$`)
      );

      // Set notation
      s = s.replace(/\b([a-zA-Z0-9]+)\s+in\s+([A-Z][A-Za-z0-9]*)\b/g, (m, left, right) =>
        /^(is|are|was|were|be|been|being|am)$/i.test(left) ? m : `${left} ∈ ${right}`
      );
      s = s.replace(/\b([A-Za-z0-9]+)\s+subset\s+([A-Za-z0-9]+)\b/g, '$1 ⊂ $2');
      s = s.replace(/\b([A-Z][A-Za-z0-9]*)\s*\^\s*([A-Z][A-Za-z0-9]*)\b/g, '$1 ∩ $2');
      s = s.replace(/\b([A-Za-z0-9]+)\s+U\s+([A-Za-z0-9]+)\b/g, '$1 ∪ $2');
      s = s.replace(/\(A\s*∪\s*B\s*∪\s*C\)'/g, '(A ∪ B ∪ C)′');
      s = s.replace(/\(A\s*∪\s*B\)'/g, '(A ∪ B)′');
      s = s.replace(/\(A\s*∩\s*B\)'/g, '(A ∩ B)′');
      s = s.replace(/\b([A-Za-z0-9]+)'(?=\s|[),.;]|$)/g, '$1′');
      s = s.replace(/empty set\s*=\s*\{\}\s*or\s*null/gi, 'empty set = ∅');

      // Math symbols & expressions
      s = s.replace(/\bpi\b/gi, 'π');
      s = s.replace(/\bdeg\b/gi, '°');
      s = s.replace(/\bsqrt\(([^)]+)\)/gi, (_, inner) =>
        stashMath(
          `$\\sqrt{${inner.replace(/\$/g, '').replace(/([a-zA-Z0-9])\*([a-zA-Z0-9])/g, '$1 \\cdot $2')}}$`
        )
      );
      s = s.replace(/\+\/-/g, '±');
      s = s.replace(/-\/\+/g, '∓');
      s = s.replace(/\!=|=<>/g, '≠');
      s = s.replace(/<=/g, '≤');
      s = s.replace(/>=/g, '≥');
      s = s.replace(/->/g, '→');

      // Multiplication 'x' between expressions/numbers/variables
      s = s.replace(/([A-Za-z0-9)′])\s+x\s+([A-Za-z0-9($])/g, '$1 × $2');
      s = s.replace(/\b([a-zA-Z0-9]+)\*([a-zA-Z0-9(])/g, '$1·$2');

      // Greek
      s = s.replace(/\bDelta\s*([A-Za-z]+)/g, (_, sym) => stashMath(`$\\Delta ${sym}$`));
      s = s.replace(/Δ/g, () => stashMath('$\\Delta$'));
      s = s.replace(/\btheta\b/g, () => stashMath('$\\theta$'));
      s = s.replace(/\blambda\b/g, () => stashMath('$\\lambda$'));
      s = s.replace(/\bmu\b/g, () => stashMath('$\\mu$'));
      s = s.replace(/\bohm\b/gi, () => stashMath('$\\Omega$'));

      s = s.replace(/@@MATH(\d+)@@/g, (_, idx) => mathTokens[Number(idx)] || '');
      s = s.replace(/\$\s*\$/g, ' ');
      return s;
    })
    .join('');

  return rendered
    .replace(/@@CURR(\d+)@@/g, (_, idx) => currencyTokens[Number(idx)] || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
/*
function cleanQuizText(val = '') {
  const cleaned = restoreSheetFractionDates(val)
    .replace(/^(?:\/\/\d+[\.\s]*|\d+\.\s*)+/, '')
    .replace(/(?:\.\s*\/\/\d+\.|\.\s*\d+\.\s+(?=[A-Z]))[\s\S]*$/, '')
    .trim();
  const safeMath = cleaned.replace(/\$(\d)/g, '\\$$1');
  const formatted = formatChemistryText(prepareMathContent(safeMath))
    .replace(/\b60\s+∈\s+the\b/g, '60 in the');

  return formatted
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\[([^\]]+)\]\{([^}]+)\}/g, '$1√($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(
      /\$([^$]+?)\^\{([^}]+)\}\$/g,
      (_, base, exp) => `${base.replace(/^\$|\$$/g, '')}${toUnicodeSuperscript(exp)}`
    )
    .replace(
      /\$([^$]+?)\^([^\s$]+)\$/g,
      (_, base, exp) => `${base.replace(/^\$|\$$/g, '')}${toUnicodeSuperscript(exp)}`
    )
    .replace(/\\/g, '')
    .replace(/\$/g, '');
}*/
function cleanQuizText(val = '') {
  const cleaned = restoreSheetFractionDates(val)
    .replace(/^(?:\/\/\d+[\.\s]*|\d+\.\s*)+/, '')
    .replace(/(?:\.\s*\/\/\d+\.|\.\s*\d+\.\s+(?=[A-Z]))[\s\S]*$/, '')
    .trim();

  // Protect currency amounts like $5 or $12.50 before prepareMathContent splits on $
  const withCurrency = cleaned.replace(
    /(?<![A-Za-z0-9$])\$(\d+(?:\.\d+)?)(?![A-Za-z0-9$])/g,
    'USD $1'
  );

  const formatted = formatChemistryText(prepareMathContent(withCurrency))
    .replace(/\b60\s+∈\s+the\b/g, '60 in the');

  return formatted
    .replace(/\$\$([\s\S]*?)\$\$/g, '($1)')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\[([^\]]+)\]\{([^}]+)\}/g, '$1√($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\text\{([^{}]+)\}/g, '$1')
    .replace(
      /\$([^$]+?)\^\{([^}]+)\}\$/g,
      (_, base, exp) => `${base.replace(/^\$|\$$/g, '')}${toUnicodeSuperscript(exp)}`
    )
    .replace(
      /\$([^$]+?)\^([^\s$]+)\$/g,
      (_, base, exp) => `${base.replace(/^\$|\$$/g, '')}${toUnicodeSuperscript(exp)}`
    )
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/\\/g, '')
    .replace(/\$/g, '')
    .trim();
}
function normalizeTutorBannerPhrases(text = '', alreadyGreeted = false) {
  let out = String(text || '').trim();
  if (!out) return '';

  const welcomePatterns = [
    /(?:^|\n+)Hello!\s*Welcome to your Pearson Edexcel International GCSE \(9-1\)[^\n.]*(?:session with Instructor Nyein Thu Aye\.?\s*)?(?:I(?:'m| am) here to help you master key definitions and concepts to secure top marks in your examinations\.?\s*)?/gi,
    /(?:^|\n+)Welcome to your Pearson Edexcel International GCSE \(9[–-]1\)[^\n.]*(?:session with Instructor Nyein Thu Aye\.?\s*)?/gi
  ];

  if (alreadyGreeted) {
    for (const pat of welcomePatterns) {
      out = out.replace(pat, '\n').trim();
    }
  } else {
    out = out.replace(
      /(Hello!\s*Welcome to your Pearson Edexcel International GCSE \(9-1\)[^\n.]*(?:session with Instructor Nyein Thu Aye\.?\s*)?(?:I(?:'m| am) here to help you master key definitions and concepts to secure top marks in your examinations\.?\s*)?)(?:\s*\1)+/gi,
      '$1'
    ).trim();
  }

  const closingPattern =
    /(?:^|\n+)Keep up the (?:fantastic|great|wonderful|good) work in Instructor Nyein Thu Aye's class!?(?:\s*Let me know if you would like to try a practice question together\.?)?/gi;

  if (alreadyGreeted) {
    out = out.replace(closingPattern, '\n').trim();
  } else {
    out = out.replace(
      /(Keep up the (?:fantastic|great|wonderful|good) work in Instructor Nyein Thu Aye's class!?(?:\s*Let me know if you would like to try a practice question together\.?)?)(?:\s*\1)+/gi,
      '$1'
    ).trim();
  }

  return out.replace(/^\n{2,}/, '').replace(/\n{3,}/g, '\n\n').trim();
}

function extractPaperYear(paper = {}) {
  const candidates = [
    paper.Exam_Series,
    paper.exam_series,
    paper.Paper_ID,
    paper.paper_id,
    paper.Title,
    paper.title
  ];
  for (const val of candidates) {
    const str = String(val || '');
    const m = str.match(/(?:^|[^0-9])(20\d{2})(?:[^0-9]|$)/);
    if (m) return m[1];
  }
  return 'Other';
}

function getPaperSubjectCode(paper = {}) {
  return String(
    paper.Subject_ID ||
      paper.Subject_Code ||
      paper.subjectId ||
      paper.subject_id ||
      paper.subjectCode ||
      paper.subject_code ||
      ''
  )
    .trim()
    .toUpperCase();
}

function getAllPastPapers(portalData) {
  if (!portalData) return [];
  const raw =
    portalData.pastPapers ||
    portalData.past_papers ||
    portalData.papers ||
    [];
  return Array.isArray(raw) ? raw : [];
}

function formatExamSeriesLabel(series = '') {
  const raw = String(series || '').trim();
  if (!raw) return '';
  const isoMatch = raw.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (isoMatch) return isoMatch[1];
  return raw;
}

function isAnnouncementActive(item = {}) {
  const raw = item.Active ?? item.active ?? true;
  if (typeof raw === 'boolean') return raw;
  const str = String(raw).trim().toLowerCase();
  return str !== 'false' && str !== '0' && str !== 'no' && str !== 'archived';
}

function getAnnouncementKey(item = {}, index = 0) {
  return String(
    item.Announcement_ID ||
      item.announcement_id ||
      item.id ||
      `${item.Title || item.title || 'notice'}-${item.Created_At || item.created_at || index}`
  ).trim();
}

function parseWorksheetItems(rawValue = '') {
  const raw = String(rawValue || '').trim();
  if (!raw) return [];

  const parts = raw
    .split(/\s*(?:\||\r?\n|,(?=\s*(?:https?:\/\/|[^,\s:|]+\s*:)))\s*/)
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.map((entry, idx) => {
    const labeledMatch = entry.match(/^([^:]+?):\s*(https?:\/\/\S+)$/i);
    if (labeledMatch) {
      return {
        label: labeledMatch[1].trim(),
        url: labeledMatch[2].trim()
      };
    }

    return {
      label: parts.length > 1 ? `Worksheet PDF ${idx + 1}` : 'Worksheet PDF',
      url: entry
    };
  });
}

function extractLearnHighlight(bodyText = '') {
  const text = String(bodyText || '').trim();
  if (!text) return { highlightLabel: '', highlightText: '', detailText: '' };

  const clauses = text
    .split(/(?<=[.;])\s+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const formulaClauses = clauses.filter((c) =>
    /(=|×|→|\^|\$|√|≤|≥|≠|±|CO₂|H₂O|Δ)/.test(c)
  );

  if (formulaClauses.length > 0) {
    const picked = formulaClauses.slice(0, 2);
    const pickedSet = new Set(picked);
    const rest = clauses.filter((c) => !pickedSet.has(c)).join(' ').trim();
    return {
      highlightLabel: 'KEY FORMULA',
      highlightText: picked.join(' • '),
      detailText: rest
    };
  }

  if (clauses.length >= 2 && clauses[0].length <= 145) {
    return {
      highlightLabel: 'KEY DEFINITION',
      highlightText: clauses[0],
      detailText: clauses.slice(1).join(' ').trim()
    };
  }

  return {
    highlightLabel: '',
    highlightText: '',
    detailText: text
  };
}

function buildGuidedSteps(lesson = {}, quizzes = [], customLessonSteps = []) {
  const lessonId = String(lesson.Lesson_ID || '').trim().toUpperCase();
  const lessonFallbackImage = getLessonFallbackImageUrl(lesson);
  const matchedSheetSteps = (Array.isArray(customLessonSteps) ? customLessonSteps : [])
    .filter(
      (row) =>
        String(row?.Lesson_ID || row?.lesson_id || '').trim().toUpperCase() === lessonId
    )
    .sort((a, b) => Number(a.Step_Order || a.step_order || 0) - Number(b.Step_Order || b.step_order || 0));

  if (matchedSheetSteps.length > 0) {
    let learnSeenCount = 0;

    const steps = matchedSheetSteps.map((row, idx) => {
      const phase = normalizePhaseName(row.Phase || row.phase || 'LEARN');
      const rowImage = resolveRenderableImageUrl(row.Image_URL || row.image_url || '');
      const explicitShowVideo = parseBooleanFlag(
        row.Show_Video ?? row.show_video ?? row.Include_Video ?? row.include_video
      );
      const isFirstLearn = phase === 'LEARN' && learnSeenCount === 0;
      if (phase === 'LEARN') learnSeenCount += 1;

      // Store raw Lesson_Steps strings; prepareMathContent runs at render time
      return {
        phase,
        badge: phase,
        heading: String(row.Heading || row.heading || lesson.Lesson_Title || `Step ${idx + 1}`).trim(),
        sublabel:
          phase === 'THINK FIRST'
            ? `${lesson.Unit_Topic || 'Core Topic'} • ~${lesson.Duration_Min || 20} mins`
            : lesson.Unit_Topic || lesson.Lesson_ID,
        highlightLabel: String(row.Highlight_Label || row.highlight_label || '').trim(),
        highlightText: String(row.Highlight_Text || row.highlight_text || '').trim(),
        body: String(row.Body_Content || row.body_content || '').trim(),
        imageUrl: rowImage || (phase === 'LEARN' ? lessonFallbackImage : ''),
        imageCaption: String(row.Image_Caption || row.image_caption || '').trim(),
        showVideo: phase === 'LEARN' && (isFirstLearn || explicitShowVideo)
      };
    });

    if (!steps.some((s) => s.phase === 'QUIZ') && Array.isArray(quizzes) && quizzes.length > 0) {
      const quizStep = {
        phase: 'QUIZ',
        badge: 'QUIZ',
        heading: 'Checkpoint Practice Quiz',
        sublabel: `${quizzes.length} Question${quizzes.length === 1 ? '' : 's'}`,
        body: 'Answer the practice questions below and check your working before the recap.',
        imageUrl: '',
        imageCaption: '',
        showVideo: false
      };
      const recapIdx = steps.findIndex((s) => s.phase === 'RECAP');
      if (recapIdx !== -1) {
        steps.splice(recapIdx, 0, quizStep);
      } else {
        steps.push(quizStep);
      }
    }

    if (!steps.some((s) => s.phase === 'RECAP')) {
      steps.push({
        phase: 'RECAP',
        badge: 'RECAP',
        heading: 'Examiner Recap & Mastery Check',
        sublabel: lesson.Lesson_ID || 'Recap',
        body:
          lesson.Examiner_Tip ||
          'Review key formulas, definitions, and mark-scheme requirements, then mark this lesson as completed.',
        imageUrl: '',
        imageCaption: '',
        showVideo: false
      });
    }

    return steps.map((item, index, arr) => ({
      ...item,
      partNumber: index + 1,
      totalParts: arr.length
    }));
  }

  const steps = [];
  const rawBlocks = String(lesson.Summary_Notes || '')
    .split(/\r?\n\s*\n|(?=(\S)\s+(?:\d+\.|•)\s+)/)
    .map((b) => String(b || '').trim())
    .filter((b) => b && !/^[•\d.]+$/.test(b));

  steps.push({
    phase: 'THINK FIRST',
    badge: 'THINK FIRST',
    heading: lesson.Lesson_Title || 'Lesson Overview',
    sublabel: `${lesson.Unit_Topic || 'Core Topic'} • ~${lesson.Duration_Min || 20} mins`,
    body: `Before reviewing "${lesson.Lesson_Title || 'this topic'}", focus on the core rules, definitions, and mark-scheme steps required for Pearson Edexcel IGCSE.`,
    showVideo: false
  });

  rawBlocks.forEach((block, idx) => {
    const cleanBlock = block.replace(/^[•\d.]+\s*/, '').trim();
    const colonIdx = cleanBlock.indexOf(':');
    const hasLeadTerm = colonIdx > 0 && colonIdx < 48;
    const rawBody = hasLeadTerm ? cleanBlock.slice(colonIdx + 1).trim() : cleanBlock;
    const extracted = extractLearnHighlight(rawBody);

    steps.push({
      phase: 'LEARN',
      badge: 'LEARN',
      heading: hasLeadTerm ? cleanBlock.slice(0, colonIdx).trim() : `Key Point ${idx + 1}`,
      sublabel: lesson.Unit_Topic || lesson.Lesson_ID,
      highlightLabel: extracted.highlightLabel,
      highlightText: extracted.highlightText,
      body: extracted.detailText || rawBody,
      imageUrl: idx === 0 ? lessonFallbackImage : '',
      showVideo: idx === 0
    });
  });

  if (Array.isArray(quizzes) && quizzes.length > 0) {
    steps.push({
      phase: 'QUIZ',
      badge: 'QUIZ',
      heading: 'Checkpoint Practice Quiz',
      sublabel: `${quizzes.length} Question${quizzes.length === 1 ? '' : 's'}`,
      body: 'Answer the practice questions below and check your working before the recap.',
      showVideo: false
    });
  }

  steps.push({
    phase: 'RECAP',
    badge: 'RECAP',
    heading: 'Examiner Recap & Mastery Check',
    sublabel: lesson.Lesson_ID || 'Recap',
    body:
      lesson.Examiner_Tip ||
      'Review key formulas, definitions, and mark-scheme requirements, then mark this lesson as completed.',
    showVideo: false
  });

  return steps.map((item, index, arr) => ({
    ...item,
    partNumber: index + 1,
    totalParts: arr.length
  }));
}

export default function App() {
  const [scriptUrl, setScriptUrl] = useState(
    () => localStorage.getItem('edexcel_script_url') || DEFAULT_SCRIPT_URL
  );
  const [studentId, setStudentId] = useState(
    () => localStorage.getItem('edexcel_student_id') || ''
  );
  const [pin, setPin] = useState(
    () => localStorage.getItem('edexcel_student_pin') || ''
  );

  const [portalData, setPortalData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [knownStudentIds, setKnownStudentIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('edexcel_known_student_ids') || '["ADMIN01"]');
    } catch {
      return ['ADMIN01'];
    }
  });

  const [readAnnouncementIds, setReadAnnouncementIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('edexcel_read_announcements') || '[]');
    } catch {
      return [];
    }
  });
  const [showAnnouncementsPanel, setShowAnnouncementsPanel] = useState(false);

  const [activeTab, setActiveTab] = useState('home');
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [guidedStepIndex, setGuidedStepIndex] = useState(0);
  const [zoomedImage, setZoomedImage] = useState(null);
  const [failedImageUrls, setFailedImageUrls] = useState({});
  const [paperSubjectCode, setPaperSubjectCode] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [completedLessons, setCompletedLessons] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('edexcel_completed_lessons') || '[]');
    } catch {
      return [];
    }
  });

  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const [aiProvider, setAiProvider] = useState('gemini');
  const [tutorSubject, setTutorSubject] = useState('4CH1 - Chemistry');
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([
    {
      role: 'assistant',
      text: 'Welcome to the Pearson Edexcel International GCSE (9–1) AI Tutor. Ask any syllabus question, calculation step, or exam technique query.'
    }
  ]);
  const [tutorLoading, setTutorLoading] = useState(false);

  const [showQuizGenModal, setShowQuizGenModal] = useState(false);
  const [genProvider, setGenProvider] = useState('gemini');
  const [genSubject, setGenSubject] = useState('4CH1 - Chemistry');
  const [genTopic, setGenTopic] = useState('');
  const [genLessonId, setGenLessonId] = useState('');
  const [genCount, setGenCount] = useState(3);
  const [genLoading, setGenLoading] = useState(false);
  const [genStatus, setGenStatus] = useState('');

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminMode, setAdminMode] = useState('addStudent');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminStatus, setAdminStatus] = useState('');
  const [adminError, setAdminError] = useState('');

  const [newStudent, setNewStudent] = useState({
    newStudentId: '',
    newPin: '',
    fullName: '',
    email: '',
    allowedSubjects: 'ALL',
    expiryDate: '2027-12-31',
    notes: 'Added via Teacher Admin'
  });

  const [newLesson, setNewLesson] = useState({
    lessonId: '',
    subjectId: '4CH1',
    unitTopic: '',
    lessonTitle: '',
    lessonOrder: '1',
    durationMin: '25',
    videoUrl: '',
    summaryNotes: '',
    examinerTip: ''
  });

  const [newAnnouncement, setNewAnnouncement] = useState({
    announcementId: '',
    type: 'Announcement',
    subjectId: 'ALL',
    title: '',
    message: '',
    targetLink: '',
    createdAt: new Date().toISOString().slice(0, 10),
    active: 'TRUE'
  });

  const isAdmin = useMemo(() => {
    const role = portalData?.student?.role || portalData?.role || '';
    return String(role).trim().toLowerCase() === 'admin';
  }, [portalData]);

  const activeAnnouncements = useMemo(() => {
    const raw =
      portalData?.announcements ||
      portalData?.notifications ||
      [];
    if (!Array.isArray(raw)) return [];

    const allowed = String(portalData?.student?.allowedSubjects || 'ALL')
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const hasAllAccess = allowed.length === 0 || allowed.includes('ALL');

    return raw
      .filter((item) => {
        if (!item || !isAnnouncementActive(item)) return false;
        const sub = String(item.Subject_ID || item.subject_id || 'ALL').trim().toUpperCase();
        if (!sub || sub === 'ALL' || hasAllAccess || isAdmin) return true;
        return allowed.includes(sub);
      })
      .slice(0, 10);
  }, [portalData, isAdmin]);

  const readAnnouncementSet = useMemo(
    () => new Set((readAnnouncementIds || []).map((id) => String(id).trim())),
    [readAnnouncementIds]
  );

  const unreadAnnouncementsCount = useMemo(() => {
    return activeAnnouncements.filter(
      (item, idx) => !readAnnouncementSet.has(getAnnouncementKey(item, idx))
    ).length;
  }, [activeAnnouncements, readAnnouncementSet]);

  const markAnnouncementRead = (key) => {
    if (!key || readAnnouncementSet.has(key)) return;
    const next = Array.from(new Set([...readAnnouncementSet, key]));
    setReadAnnouncementIds(next);
    localStorage.setItem('edexcel_read_announcements', JSON.stringify(next));
  };

  const markAllAnnouncementsRead = () => {
    const keys = activeAnnouncements.map((item, idx) => getAnnouncementKey(item, idx));
    const next = Array.from(new Set([...readAnnouncementSet, ...keys]));
    setReadAnnouncementIds(next);
    localStorage.setItem('edexcel_read_announcements', JSON.stringify(next));
  };

  const existingIdSet = useMemo(() => {
    const set = new Set((knownStudentIds || []).map((id) => String(id).trim().toUpperCase()));
    if (portalData?.student?.studentId) {
      set.add(String(portalData.student.studentId).trim().toUpperCase());
    }
    if (Array.isArray(portalData?.students)) {
      portalData.students.forEach((s) => {
        const sid = s?.Student_ID || s?.studentId || s?.id;
        if (sid) set.add(String(sid).trim().toUpperCase());
      });
    }
    return set;
  }, [knownStudentIds, portalData]);

  useEffect(() => {
    if (studentId && pin && !portalData) {
      fetchPortalData(studentId, pin, scriptUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPortalData = async (id, accessPin, urlToUse = scriptUrl) => {
    setLoading(true);
    setAuthError('');
    try {
      const data = await requestBackend(
        {
          action: 'getPortalData',
          studentId: id.trim(),
          pin: accessPin.trim()
        },
        urlToUse
      );

      if (!data.success) {
        setAuthError(data.message || 'Verification failed.');
        setPortalData(null);
      } else {
        setPortalData(data);
        localStorage.setItem('edexcel_student_id', id.trim());
        localStorage.setItem('edexcel_student_pin', accessPin.trim());
        localStorage.setItem('edexcel_script_url', (urlToUse || DEFAULT_SCRIPT_URL).trim());

        const updatedIds = new Set(
          (JSON.parse(localStorage.getItem('edexcel_known_student_ids') || '["ADMIN01"]') || []).map(
            (x) => String(x).trim().toUpperCase()
          )
        );
        if (id.trim()) updatedIds.add(id.trim().toUpperCase());
        if (Array.isArray(data.students)) {
          data.students.forEach((s) => {
            const sid = s?.Student_ID || s?.studentId || s?.id;
            if (sid) updatedIds.add(String(sid).trim().toUpperCase());
          });
        }
        const arr = Array.from(updatedIds);
        setKnownStudentIds(arr);
        localStorage.setItem('edexcel_known_student_ids', JSON.stringify(arr));

        if (data.subjects && data.subjects.length > 0) {
          const firstSub = `${data.subjects[0].Subject_Code} - ${data.subjects[0].Subject_Name}`;
          setTutorSubject(firstSub);
          setGenSubject(firstSub);
          setNewLesson((prev) => ({ ...prev, subjectId: data.subjects[0].Subject_ID }));
          setPaperSubjectCode((prev) => prev || String(data.subjects[0].Subject_Code || data.subjects[0].Subject_ID || '').trim());
        }
        if (data.lessons && data.lessons.length > 0) {
          setGenLessonId(data.lessons[0].Lesson_ID);
          setGenTopic(data.lessons[0].Lesson_Title || '');
        }
      }
    } catch (err) {
      setAuthError(
        `Unable to reach server (${err?.message || 'connection error'}). Please check your internet connection and Apps Script deployment.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    fetchPortalData(studentId, pin, scriptUrl);
  };

  const handleLogout = () => {
    localStorage.removeItem('edexcel_student_id');
    localStorage.removeItem('edexcel_student_pin');
    setPortalData(null);
    setSelectedSubject(null);
    setSelectedLesson(null);
    setGuidedStepIndex(0);
    setPaperSubjectCode('');
    setShowAnnouncementsPanel(false);
    setActiveTab('home');
  };

  const toggleLessonComplete = (lessonId) => {
    const updated = completedLessons.includes(lessonId)
      ? completedLessons.filter((id) => id !== lessonId)
      : [...completedLessons, lessonId];
    setCompletedLessons(updated);
    localStorage.setItem('edexcel_completed_lessons', JSON.stringify(updated));
  };

  const handleAskTutor = async (e) => {
    e.preventDefault();
    if (!tutorQuestion.trim() || tutorLoading) return;

    const userMsg = tutorQuestion.trim();
    setTutorQuestion('');
    setChatHistory((prev) => [...prev, { role: 'user', text: userMsg }]);
    setTutorLoading(true);

    try {
      const data = await requestBackend(
        {
          action: 'askTutor',
          studentId: studentId.trim(),
          pin: pin.trim(),
          provider: aiProvider,
          subject: tutorSubject,
          lessonTitle: selectedLesson ? selectedLesson.Lesson_Title : '',
          question: userMsg
        },
        scriptUrl
      );
      const priorAssistantCount = chatHistory.filter((m) => m.role === 'assistant').length;
      const rawAnswer = data.success ? data.answer : data.message || 'Unable to generate response.';
      const cleanAnswer = normalizeTutorBannerPhrases(rawAnswer, priorAssistantCount >= 1);

      setChatHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: cleanAnswer
        }
      ]);
    } catch {
      setChatHistory((prev) => [
        ...prev,
        { role: 'assistant', text: 'Connection error while contacting AI Tutor.' }
      ]);
    } finally {
      setTutorLoading(false);
    }
  };

  const openQuizGenerator = (presetLesson = null) => {
    const targetLesson = presetLesson || selectedLesson || portalData?.lessons?.[0] || null;
    const targetSub =
      selectedSubject ||
      portalData?.subjects?.find((s) => s.Subject_ID === targetLesson?.Subject_ID) ||
      portalData?.subjects?.[0] ||
      null;

    setGenProvider(aiProvider);
    setGenSubject(targetSub ? `${targetSub.Subject_Code} - ${targetSub.Subject_Name}` : '4CH1 - Chemistry');
    setGenLessonId(targetLesson?.Lesson_ID || '4CH1-L01');
    setGenTopic(targetLesson?.Lesson_Title || targetLesson?.Unit_Topic || 'Core Syllabus Topic');
    setGenCount(3);
    setGenStatus('');
    setShowQuizGenModal(true);
  };

  const handleGenerateQuiz = async (e) => {
    e.preventDefault();
    if (!isAdmin || genLoading) return;
    setGenLoading(true);
    setGenStatus('');

    try {
      const data = await requestBackend(
        {
          action: 'generateQuiz',
          studentId: studentId.trim(),
          pin: pin.trim(),
          provider: genProvider,
          subject: genSubject.trim(),
          topic: genTopic.trim(),
          lessonId: genLessonId.trim(),
          count: String(genCount || 3)
        },
        scriptUrl
      );

      if (!data.success) {
        setGenStatus(data.message || 'Failed to generate quiz questions.');
      } else {
        const addedQuizzes = data.quizzes || [];
        setPortalData((prev) => ({
          ...prev,
          quizzes: [...(prev?.quizzes || []), ...addedQuizzes]
        }));
        setQuizSubmitted(false);
        setGenStatus(`Generated and saved ${addedQuizzes.length} quiz question(s) to ${genLessonId.trim()}.`);
      }
    } catch {
      setGenStatus('Network error while generating quizzes.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin || adminLoading) return;
    setAdminStatus('');
    setAdminError('');

    if (adminMode === 'addStudent') {
      const normalizedId = newStudent.newStudentId.trim().toUpperCase();
      if (!normalizedId) {
        setAdminError('Student ID is required.');
        return;
      }
      if (existingIdSet.has(normalizedId)) {
        setAdminError(`Student ID "${normalizedId}" already exists. Duplicate Student ID is not allowed.`);
        return;
      }
    }

    setAdminLoading(true);

    try {
      const normalizedId = newStudent.newStudentId.trim().toUpperCase();
      const annId =
        newAnnouncement.announcementId.trim() ||
        `ANN-${String(Date.now()).slice(-4)}`;
      const params =
        adminMode === 'addStudent'
          ? {
              action: 'adminAction',
              subAction: 'addStudent',
              adminId: studentId.trim(),
              adminPin: pin.trim(),
              newStudentId: normalizedId,
              newPin: newStudent.newPin.trim(),
              fullName: newStudent.fullName.trim(),
              email: (newStudent.email || '').trim(),
              allowedSubjects: newStudent.allowedSubjects.trim() || 'ALL',
              expiryDate: newStudent.expiryDate.trim(),
              notes: newStudent.notes.trim()
            }
          : adminMode === 'addAnnouncement'
          ? {
              action: 'adminAction',
              subAction: 'addAnnouncement',
              adminId: studentId.trim(),
              adminPin: pin.trim(),
              announcementId: annId,
              type: newAnnouncement.type.trim() || 'Announcement',
              subjectId: (newAnnouncement.subjectId || 'ALL').trim().toUpperCase() || 'ALL',
              title: newAnnouncement.title.trim(),
              message: newAnnouncement.message.trim(),
              targetLink: newAnnouncement.targetLink.trim(),
              createdAt: newAnnouncement.createdAt.trim() || new Date().toISOString().slice(0, 10),
              active: newAnnouncement.active
            }
          : {
              action: 'adminAction',
              subAction: 'addLesson',
              adminId: studentId.trim(),
              adminPin: pin.trim(),
              lessonId: newLesson.lessonId.trim(),
              subjectId: newLesson.subjectId.trim(),
              unitTopic: newLesson.unitTopic.trim(),
              lessonTitle: newLesson.lessonTitle.trim(),
              lessonOrder: newLesson.lessonOrder.trim() || '1',
              durationMin: newLesson.durationMin.trim() || '25',
              videoUrl: newLesson.videoUrl.trim(),
              summaryNotes: newLesson.summaryNotes.trim(),
              examinerTip: newLesson.examinerTip.trim()
            };

      const data = await requestBackend(params, scriptUrl);

      if (!data.success) {
        setAdminError(data.message || 'Admin action failed.');
      } else {
        setAdminStatus(data.message || 'Saved successfully.');
        if (adminMode === 'addStudent') {
          const nextIds = Array.from(new Set([...existingIdSet, normalizedId]));
          setKnownStudentIds(nextIds);
          localStorage.setItem('edexcel_known_student_ids', JSON.stringify(nextIds));

          setNewStudent({
            newStudentId: '',
            newPin: '',
            fullName: '',
            email: '',
            allowedSubjects: 'ALL',
            expiryDate: '2027-12-31',
            notes: 'Added via Teacher Admin'
          });
        } else if (adminMode === 'addAnnouncement') {
          const createdItem = {
            Announcement_ID: annId,
            Type: newAnnouncement.type.trim() || 'Announcement',
            Subject_ID: (newAnnouncement.subjectId || 'ALL').trim().toUpperCase() || 'ALL',
            Title: newAnnouncement.title.trim(),
            Message: newAnnouncement.message.trim(),
            Target_Link: newAnnouncement.targetLink.trim(),
            Created_At: newAnnouncement.createdAt.trim() || new Date().toISOString().slice(0, 10),
            Active: newAnnouncement.active
          };
          setPortalData((prev) => ({
            ...prev,
            announcements: [createdItem, ...(prev?.announcements || [])]
          }));
          setNewAnnouncement((prev) => ({
            ...prev,
            announcementId: '',
            title: '',
            message: '',
            targetLink: ''
          }));
        } else {
          setNewLesson((prev) => ({
            ...prev,
            lessonId: '',
            unitTopic: '',
            lessonTitle: '',
            videoUrl: '',
            summaryNotes: '',
            examinerTip: ''
          }));
          await fetchPortalData(studentId, pin, scriptUrl);
        }
      }
    } catch {
      setAdminError('Network error while saving admin changes.');
    } finally {
      setAdminLoading(false);
    }
  };

  const subjectLessons = useMemo(() => {
    if (!portalData || !selectedSubject) return [];
    return portalData.lessons
      .filter((l) => String(l.Subject_ID).trim() === String(selectedSubject.Subject_ID).trim())
      .sort((a, b) => Number(a.Lesson_Order || 0) - Number(b.Lesson_Order || 0));
  }, [portalData, selectedSubject]);

  const lessonQuizzes = useMemo(() => {
    if (!portalData || !selectedLesson) return [];
    return portalData.quizzes.filter(
      (q) => String(q.Lesson_ID).trim() === String(selectedLesson.Lesson_ID).trim()
    );
  }, [portalData, selectedLesson]);

  const guidedSteps = useMemo(() => {
    if (!selectedLesson) return [];
    const sheetSteps =
      portalData?.lessonSteps ||
      portalData?.lesson_steps ||
      portalData?.steps ||
      [];
    return buildGuidedSteps(selectedLesson, lessonQuizzes, sheetSteps);
  }, [portalData, selectedLesson, lessonQuizzes]);

  const currentGuidedStep = useMemo(() => {
    if (!guidedSteps.length) return null;
    const safeIdx = Math.min(Math.max(guidedStepIndex, 0), guidedSteps.length - 1);
    return guidedSteps[safeIdx];
  }, [guidedSteps, guidedStepIndex]);

  const lessonSlides = useMemo(() => {
    const allSlides = Array.isArray(portalData?.slides) ? portalData.slides : [];
    if (!selectedLesson) return [];

    const targetLessonId = String(selectedLesson.Lesson_ID || '').trim().toLowerCase();
    const targetLessonTitle = String(selectedLesson.Lesson_Title || '').trim().toLowerCase();

    return allSlides.filter((slide) => {
      if (!slide) return false;
      const slideLessonId = String(
        slide.lessonId || slide.Lesson_ID || slide.topicId || slide.Topic_ID || ''
      )
        .trim()
        .toLowerCase();
      const slideTitle = String(slide.title || slide.Title || '').trim().toLowerCase();

      if (targetLessonId && slideLessonId) {
        return slideLessonId === targetLessonId;
      }

      if (!slideLessonId && targetLessonTitle && slideTitle) {
        return slideTitle === targetLessonTitle;
      }

      return false;
    });
  }, [portalData, selectedLesson]);

  const worksheetItems = useMemo(() => {
    return parseWorksheetItems(selectedLesson?.Worksheet_PDF_URL);
  }, [selectedLesson]);

  const availablePaperSubjects = useMemo(() => {
    if (!portalData) return [];
    const subjects = Array.isArray(portalData.subjects) ? portalData.subjects : [];
    const allPapers = getAllPastPapers(portalData);
    const paperCodes = Array.from(
      new Set(allPapers.map((p) => getPaperSubjectCode(p)).filter(Boolean))
    );

    if (subjects.length > 0) {
      const mapByCode = new Map();
      subjects.forEach((s) => {
        const code = String(s.Subject_Code || s.Subject_ID || '').trim();
        if (!code) return;
        mapByCode.set(code.toUpperCase(), {
          code,
          name: String(s.Subject_Name || code).trim()
        });
      });
      paperCodes.forEach((code) => {
        if (!mapByCode.has(code)) {
          mapByCode.set(code, { code, name: code });
        }
      });
      return Array.from(mapByCode.values());
    }

    return paperCodes.map((code) => ({ code, name: code }));
  }, [portalData]);

  const activePaperSubject = useMemo(() => {
    if (selectedSubject?.Subject_Code || selectedSubject?.Subject_ID) {
      return String(selectedSubject.Subject_Code || selectedSubject.Subject_ID).trim().toUpperCase();
    }
    if (paperSubjectCode) {
      return String(paperSubjectCode).trim().toUpperCase();
    }
    if (availablePaperSubjects.length > 0) {
      return availablePaperSubjects[0].code.toUpperCase();
    }
    return '';
  }, [selectedSubject, paperSubjectCode, availablePaperSubjects]);

  const filteredPapers = useMemo(() => {
    if (!portalData || !activePaperSubject) return [];
    const q = searchQuery.trim().toLowerCase();
    return getAllPastPapers(portalData).filter((p) => {
      const pSub = getPaperSubjectCode(p);
      if (pSub !== activePaperSubject) return false;
      if (!q) return true;
      const yearLabel = extractPaperYear(p).toLowerCase();
      return (
        String(p.Title || p.title || '').toLowerCase().includes(q) ||
        String(p.Exam_Series || p.exam_series || '').toLowerCase().includes(q) ||
        String(p.Paper_Number || p.paper_number || '').toLowerCase().includes(q) ||
        yearLabel.includes(q)
      );
    });
  }, [portalData, activePaperSubject, searchQuery]);

  const papersByYear = useMemo(() => {
    const groups = new Map();
    filteredPapers.forEach((paper) => {
      const year = extractPaperYear(paper);
      if (!groups.has(year)) {
        groups.set(year, []);
      }
      groups.get(year).push(paper);
    });

    const sortedYears = Array.from(groups.keys()).sort((a, b) => {
      const numA = Number(a);
      const numB = Number(b);
      if (!Number.isNaN(numA) && !Number.isNaN(numB)) return numB - numA;
      if (!Number.isNaN(numA)) return -1;
      if (!Number.isNaN(numB)) return 1;
      return String(b).localeCompare(String(a));
    });

    return sortedYears.map((year) => ({
      year,
      papers: groups.get(year) || []
    }));
  }, [filteredPapers]);

  if (!portalData) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-5">
        <div className="max-w-md w-full mx-auto my-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-7 shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white">
                  Edexcel IGCSE (9–1)
                </h1>
                <p className="text-xs text-amber-400 font-medium">
                  Instructor: Nyein Thu Aye
                </p>
                <p className="text-xs text-amber-400 font-medium">
                  success4myedu@gmail.com
                </p>
              </div>
            </div>

            <div className="bg-slate-800/60 border border-slate-700/70 rounded-2xl p-3.5 mb-6 flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                Authorized Student Access Only. Enter your registered Student ID and Access PIN provided by your instructor. Account sharing is monitored and restricted by device limit.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Student ID
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. STU001 or ADMIN01"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Access PIN
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 font-semibold text-white transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Verifying Access...
                  </>
                ) : (
                  'Sign In to Study Portal'
                )}
              </button>
            </form>
          </div>
        </div>

        <footer className="text-center text-xs text-slate-500 pt-6">
          © Copyright Nyein Thu Aye 2026
        </footer>
      </div>
    );
  }

  const embedVideoUrl = toEmbedVideoUrl(selectedLesson?.Video_URL);
  const activeStepImageUrl =
    currentGuidedStep?.imageUrl ||
    (currentGuidedStep?.phase === 'LEARN' ? getLessonFallbackImageUrl(selectedLesson) : '');
  const shouldShowVideoOnStep = Boolean(currentGuidedStep?.showVideo && selectedLesson?.Video_URL);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-24 flex flex-col">
      <header className="bg-slate-900 text-white px-4 py-3.5 sticky top-0 z-30 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm tracking-tight truncate">Edexcel IGCSE (9–1)</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {isAdmin ? 'Admin' : 'Verified'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">Instructor: Nyein Thu Aye</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAnnouncementsPanel((prev) => !prev)}
              title="Notifications & Announcements"
              className="relative p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            >
              <Bell className="w-4 h-4" />
              {unreadAnnouncementsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadAnnouncementsCount > 9 ? '9+' : unreadAnnouncementsCount}
                </span>
              )}
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => openQuizGenerator()}
                  className="px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>AI Quiz</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminStatus('');
                    setAdminError('');
                    setShowAdminModal(true);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl w-full mx-auto px-4 pt-5 flex-1">
        {activeTab === 'home' && (
          <>
            {!selectedSubject && (
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-slate-900 to-blue-900 text-white rounded-2xl p-5 shadow-sm">
                  <p className="text-xs uppercase tracking-wider text-blue-300 font-semibold">
                    Welcome back, {portalData.student.fullName}
                  </p>
                  <h2 className="text-lg font-bold mt-1">
                    Pearson Edexcel International GCSE (9–1)
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    Select a subject below to access chapter notes, video lessons, worksheets, and practice quizzes.
                  </p>
                </div>

                {(showAnnouncementsPanel || unreadAnnouncementsCount > 0 || activeAnnouncements.length > 0) && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Megaphone className="w-4 h-4 text-blue-600" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                          Lesson Updates & Announcements
                        </h3>
                        {unreadAnnouncementsCount > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                            {unreadAnnouncementsCount} New
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {unreadAnnouncementsCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllAnnouncementsRead}
                            className="text-[11px] font-semibold text-blue-600 hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowAnnouncementsPanel((prev) => !prev)}
                          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                        >
                          {showAnnouncementsPanel ? 'Hide' : 'Toggle'}
                        </button>
                      </div>
                    </div>

                    {activeAnnouncements.length === 0 ? (
                      <p className="text-xs text-slate-500 py-1">
                        No active announcements right now.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {(showAnnouncementsPanel ? activeAnnouncements : activeAnnouncements.slice(0, 3)).map(
                          (item, idx) => {
                            const key = getAnnouncementKey(item, idx);
                            const isUnread = !readAnnouncementSet.has(key);
                            const noticeType = String(item.Type || item.type || 'Announcement').trim();
                            const subCode = String(item.Subject_ID || item.subject_id || 'ALL').trim();
                            const dateLabel = formatExamSeriesLabel(item.Created_At || item.created_at || '');
                            const linkUrl = String(item.Target_Link || item.target_link || '').trim();

                            return (
                              <div
                                key={key}
                                onClick={() => markAnnouncementRead(key)}
                                className={`p-3 rounded-xl border transition cursor-pointer ${
                                  isUnread
                                    ? 'bg-blue-50/60 border-blue-200'
                                    : 'bg-slate-50 border-slate-200/80'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                        noticeType.toLowerCase() === 'lesson'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-amber-100 text-amber-800'
                                      }`}
                                    >
                                      {noticeType}
                                    </span>
                                    {subCode && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                                        {subCode}
                                      </span>
                                    )}
                                    {isUnread && (
                                      <span className="w-2 h-2 rounded-full bg-blue-600 inline-block" />
                                    )}
                                  </div>
                                  {dateLabel && (
                                    <span className="text-[10px] text-slate-400">{dateLabel}</span>
                                  )}
                                </div>

                                <p className="text-xs font-bold text-slate-900 mt-1.5">
                                  {item.Title || item.title}
                                </p>
                                {(item.Message || item.message) && (
                                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                                    {item.Message || item.message}
                                  </p>
                                )}
                                {linkUrl && (
                                  <a
                                    href={linkUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      markAnnouncementRead(key);
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline mt-1.5"
                                  >
                                    <span>Open Link</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            );
                          }
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {portalData.subjects.map((sub) => {
                    const IconComp = SUBJECT_ICONS[sub.Icon_Name] || BookOpen;
                    const count = portalData.lessons.filter(
                      (l) => String(l.Subject_ID).trim() === String(sub.Subject_ID).trim()
                    ).length;

                    return (
                      <button
                        key={sub.Subject_ID}
                        onClick={() => {
                          setSelectedSubject(sub);
                          setSelectedLesson(null);
                          setPaperSubjectCode(String(sub.Subject_Code || sub.Subject_ID || '').trim());
                        }}
                        className="bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 text-left shadow-sm transition group"
                      >
                        <div className="flex items-start justify-between">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
                            <IconComp className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                            {sub.Subject_Code}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 mt-3">{sub.Subject_Name}</h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{sub.Description}</p>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-blue-600">
                          <span>{count} Published Lesson{count === 1 ? '' : 's'}</span>
                          <span>Open →</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedSubject && !selectedLesson && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedSubject(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-2 rounded-xl"
                  >
                    <ChevronLeft className="w-4 h-4" /> All Subjects
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminMode('addLesson');
                        setNewLesson((prev) => ({ ...prev, subjectId: selectedSubject.Subject_ID }));
                        setAdminStatus('');
                        setAdminError('');
                        setShowAdminModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-3 py-2 rounded-xl"
                    >
                      <BookPlus className="w-4 h-4" /> Add Lesson
                    </button>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                    {selectedSubject.Subject_Code} • {selectedSubject.Level}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-2">
                    {selectedSubject.Subject_Name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">{selectedSubject.Description}</p>
                </div>

                {subjectLessons.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                    No published lessons available for this subject yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {subjectLessons.map((lesson) => {
                      const isDone = completedLessons.includes(lesson.Lesson_ID);
                      return (
                        <button
                          key={lesson.Lesson_ID}
                          onClick={() => {
                            setSelectedLesson(lesson);
                            setGuidedStepIndex(0);
                            setQuizAnswers({});
                            setQuizSubmitted(false);
                          }}
                          className="w-full bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 text-left shadow-sm transition flex items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                                {lesson.Lesson_ID}
                              </span>
                              <span className="text-xs text-slate-500">{lesson.Unit_Topic}</span>
                            </div>
                            <h3 className="font-bold text-slate-900 text-sm">
                              {lesson.Lesson_Title}
                            </h3>
                            <p className="text-xs text-slate-400">
                              Duration: {lesson.Duration_Min} mins
                            </p>
                          </div>
                          {isDone ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-6 h-6 text-slate-300 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {selectedSubject && selectedLesson && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    onClick={() => setSelectedLesson(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-white border border-slate-200 px-3 py-2 rounded-xl"
                  >
                    <ChevronLeft className="w-4 h-4" /> Lessons
                  </button>

                  <div className="flex items-center gap-2 flex-wrap">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openQuizGenerator(selectedLesson)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Generate Quizzes
                      </button>
                    )}

                    <button
                      onClick={() => toggleLessonComplete(selectedLesson.Lesson_ID)}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border transition ${
                        completedLessons.includes(selectedLesson.Lesson_ID)
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {completedLessons.includes(selectedLesson.Lesson_ID) ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Completed
                        </>
                      ) : (
                        <>
                          <Circle className="w-4 h-4 text-slate-400" /> Mark as Completed
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm divide-y divide-slate-200">
                  {/* Lesson title & phase shading navigation */}
                  <div className="px-5 py-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 flex-wrap">
                      <span>
                        {selectedLesson.Subject_ID} · {selectedLesson.Lesson_ID} · {selectedLesson.Unit_Topic}
                      </span>
                      <span>{selectedLesson.Duration_Min} mins · Nyein Thu Aye</span>
                    </div>

                    <h2 className="text-xl font-bold text-slate-950 leading-snug">
                      <FormattedTutorMessage content={prepareMathContent(selectedLesson.Lesson_Title)} />
                    </h2>

                    {currentGuidedStep && (
                      <div className="pt-1">
                        <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider flex-wrap">
                          {['THINK FIRST', 'LEARN', 'QUIZ', 'RECAP'].map((phaseName) => {
                            const isCurrentPhase = currentGuidedStep.phase === phaseName;
                            const targetIdx = guidedSteps.findIndex((s) => s.phase === phaseName);
                            const isAvailable = targetIdx !== -1;

                            return (
                              <button
                                key={phaseName}
                                type="button"
                                disabled={!isAvailable}
                                onClick={() => {
                                  if (isAvailable) {
                                    setGuidedStepIndex(targetIdx);
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-full whitespace-nowrap transition ${
                                  isCurrentPhase
                                    ? 'bg-blue-100 text-blue-800 shadow-xs'
                                    : isAvailable
                                    ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-950 cursor-pointer'
                                    : 'bg-slate-50 text-slate-300 cursor-not-allowed'
                                }`}
                              >
                                {phaseName}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Continuous editorial step content */}
                  {currentGuidedStep && (
                    <div className="px-5 py-6 space-y-5">
                      <div className="space-y-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                          {currentGuidedStep.badge} · {currentGuidedStep.sublabel}
                        </p>
                        <h3 className="text-lg font-bold text-slate-950">
                          <FormattedTutorMessage content={prepareMathContent(currentGuidedStep.heading)} />
                        </h3>
                        <p className="text-xs font-semibold text-slate-500">
                          Part {currentGuidedStep.partNumber} of {currentGuidedStep.totalParts}
                        </p>
                      </div>

                      {currentGuidedStep.highlightText && (
                        <div className="border-l-2 border-blue-600 pl-4 py-0.5 space-y-1">
                          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                            {currentGuidedStep.highlightLabel || 'KEY CONCEPT'}
                          </span>
                          <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                            <FormattedTutorMessage content={prepareMathContent(currentGuidedStep.highlightText)} />
                          </div>
                        </div>
                      )}

                      {currentGuidedStep.body && (
                        <div className="text-[15px] text-slate-800 leading-loose">
                          <FormattedTutorMessage content={prepareMathContent(currentGuidedStep.body)} />
                        </div>
                      )}

                      {activeStepImageUrl && !failedImageUrls[activeStepImageUrl] && (
                        <figure className="space-y-2 pt-1">
                          <div
                            onClick={() =>
                              setZoomedImage({
                                url: activeStepImageUrl,
                                caption: currentGuidedStep.imageCaption || currentGuidedStep.heading
                              })
                            }
                            className="relative group cursor-zoom-in overflow-hidden rounded-lg bg-slate-50 flex items-center justify-center"
                          >
                            <img
                              src={activeStepImageUrl}
                              alt={currentGuidedStep.imageCaption || currentGuidedStep.heading}
                              loading="lazy"
                              onError={() =>
                                setFailedImageUrls((prev) => ({
                                  ...prev,
                                  [activeStepImageUrl]: true
                                }))
                              }
                              className="w-full max-h-96 object-contain mx-auto transition-transform duration-200 group-hover:scale-[1.01]"
                            />
                            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900/75 text-white text-[10px] font-semibold">
                              <ZoomIn className="w-3 h-3" /> Tap to zoom
                            </span>
                          </div>
                          {currentGuidedStep.imageCaption && (
                            <figcaption className="text-xs text-slate-500">
                              <FormattedTutorMessage content={currentGuidedStep.imageCaption} />
                            </figcaption>
                          )}
                        </figure>
                      )}

                      {activeStepImageUrl && failedImageUrls[activeStepImageUrl] && (
                        <a
                          href={activeStepImageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 hover:underline"
                        >
                          <ImageIcon className="w-4 h-4" />
                          <span>Open Diagram in New Tab</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {shouldShowVideoOnStep && (
                        <div className="space-y-2 pt-1">
                          {embedVideoUrl ? (
                            <div className="aspect-video w-full overflow-hidden rounded-lg bg-slate-950">
                              <iframe
                                src={embedVideoUrl}
                                title={selectedLesson.Lesson_Title}
                                className="w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          ) : null}
                          <a
                            href={selectedLesson.Video_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
                          >
                            <PlayCircle className="w-4 h-4" />
                            <span>Open Video Lesson in New Tab</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}

                      {currentGuidedStep.phase === 'QUIZ' && lessonQuizzes.length > 0 && (
                        <div className="space-y-4 pt-2 border-t border-slate-200">
                          {lessonQuizzes.map((q, idx) => {
                            const chosen = quizAnswers[q.Quiz_ID];
                            const correct = String(q.Correct_Option).trim().toUpperCase();

                            return (
                              <div
                                key={q.Quiz_ID}
                                className="pb-4 border-b border-slate-200 last:border-b-0 space-y-2.5"
                              >
                                <p className="text-sm font-semibold text-slate-900">
                                  {idx + 1}. {cleanQuizText(q.Question_Text)}
                                </p>
                                <div className="space-y-1.5">
                                  {['A', 'B', 'C', 'D'].map((opt) => {
                                    const label = q[`Option_${opt}`];
                                    if (!label) return null;
                                    const isSelected = chosen === opt;
                                    let btnStyle = 'bg-white border-slate-200 text-slate-700';

                                    if (quizSubmitted) {
                                      if (opt === correct) {
                                        btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                                      } else if (isSelected && opt !== correct) {
                                        btnStyle = 'bg-rose-50 border-rose-500 text-rose-900';
                                      }
                                    } else if (isSelected) {
                                      btnStyle = 'bg-blue-50 border-blue-500 text-blue-900 font-semibold';
                                    }

                                    return (
                                      <button
                                        key={opt}
                                        type="button"
                                        disabled={quizSubmitted}
                                        onClick={() =>
                                          setQuizAnswers((prev) => ({ ...prev, [q.Quiz_ID]: opt }))
                                        }
                                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition ${btnStyle}`}
                                      >
                                        <span className="font-bold mr-2">{opt}.</span>
                                        {cleanQuizText(label)}
                                      </button>
                                    );
                                  })}
                                </div>

                                {quizSubmitted && q.Explanation && (
                                  <p className="text-xs text-slate-600 border-l-2 border-slate-300 pl-3 py-1">
                                    <span className="font-bold text-slate-800">Explanation: </span>
                                    {cleanQuizText(q.Explanation)}
                                  </p>
                                )}
                              </div>
                            );
                          })}

                          <button
                            type="button"
                            onClick={() => setQuizSubmitted(true)}
                            className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition"
                          >
                            Check Quiz Answers
                          </button>
                        </div>
                      )}

                      {(worksheetItems.length > 0 || selectedLesson.Mark_Scheme_URL) && (
                        <div className="border-t border-slate-200 divide-y divide-slate-200 text-xs">
                          {worksheetItems.map((ws, idx) => (
                            <a
                              key={`${ws.url}-${idx}`}
                              href={ws.url}
                              target="_blank"
                              rel="noreferrer"
                              className="py-3 flex items-center justify-between gap-2 text-slate-800 hover:text-blue-700 font-medium"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                                <span className="truncate">{ws.label}</span>
                              </span>
                              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </a>
                          ))}
                          {selectedLesson.Mark_Scheme_URL && (
                            <a
                              href={selectedLesson.Mark_Scheme_URL}
                              target="_blank"
                              rel="noreferrer"
                              className="py-3 flex items-center justify-between gap-2 text-slate-800 hover:text-emerald-700 font-medium"
                            >
                              <span className="flex items-center gap-2">
                                <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>Mark Scheme PDF</span>
                              </span>
                              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </a>
                          )}
                        </div>
                      )}

                      {lessonSlides.length > 0 && (
                        <details className="border-t border-slate-200 pt-3">
                          <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-slate-700 hover:text-blue-700">
                            Teaching Slides ({lessonSlides.length})
                          </summary>
                          <div className="pt-3">
                            <SlidesSection slides={lessonSlides} compact />
                          </div>
                        </details>
                      )}
                    </div>
                  )}

                  {/* Step navigation */}
                  <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={guidedStepIndex === 0}
                      onClick={() => setGuidedStepIndex((prev) => Math.max(0, prev - 1))}
                      className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-800 transition"
                    >
                      ← Back
                    </button>

                    {guidedStepIndex < guidedSteps.length - 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setGuidedStepIndex((prev) => Math.min(guidedSteps.length - 1, prev + 1))
                        }
                        className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition"
                      >
                        Continue →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleLessonComplete(selectedLesson.Lesson_ID)}
                        className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
                      >
                        {completedLessons.includes(selectedLesson.Lesson_ID)
                          ? 'Completed ✓'
                          : 'Finish & Mark Completed'}
                      </button>
                    )}
                  </div>
                </article>
              </div>
            )}
          </>
        )}

        {activeTab === 'papers' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pearson Edexcel Past Papers & Mark Schemes
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a subject below to view past papers grouped by exam year.
                </p>
              </div>

              {availablePaperSubjects.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {availablePaperSubjects.map((sub) => {
                    const isActive = activePaperSubject === sub.code.toUpperCase();
                    return (
                      <button
                        key={sub.code}
                        type="button"
                        onClick={() => {
                          setSelectedSubject(null);
                          setSelectedLesson(null);
                          setPaperSubjectCode(sub.code);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          isActive
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400'
                        }`}
                      >
                        {sub.code} • {sub.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder={`Search ${activePaperSubject || 'selected subject'} paper title, year, or exam series...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {papersByYear.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                No past papers available for {activePaperSubject || 'this subject'}.
              </div>
            ) : (
              <div className="space-y-4">
                {papersByYear.map((group) => (
                  <div
                    key={`${activePaperSubject}-${group.year}`}
                    className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {group.year === 'Other' ? 'Other Series' : `${group.year} Past Papers`}
                        </span>
                        <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                          {activePaperSubject}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {group.papers.length} {group.papers.length === 1 ? 'Paper' : 'Papers'}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {group.papers.map((paper, pIdx) => {
                        const qpUrl = paper.Question_Paper_URL || paper.question_paper_url || '';
                        const msUrl = paper.Mark_Scheme_URL || paper.mark_scheme_url || '';
                        const erUrl = paper.Examiner_Report_URL || paper.examiner_report_url || '';
                        const seriesLabel = formatExamSeriesLabel(paper.Exam_Series || paper.exam_series || '');
                        const paperNum = paper.Paper_Number || paper.paper_number || '';
                        const titleText = paper.Title || paper.title || paperNum || `Paper ${pIdx + 1}`;

                        return (
                          <div
                            key={paper.Paper_ID || paper.paper_id || `${activePaperSubject}-${group.year}-${pIdx}`}
                            className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500">
                                {seriesLabel && (
                                  <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                                    {seriesLabel}
                                  </span>
                                )}
                                {paperNum && <span>{paperNum}</span>}
                              </div>
                              <h3 className="font-bold text-sm text-slate-900 mt-1">{titleText}</h3>
                            </div>

                            <div className="flex flex-wrap gap-2 shrink-0">
                              {qpUrl && (
                                <a
                                  href={qpUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white transition"
                                >
                                  Question Paper
                                </a>
                              )}
                              {msUrl && (
                                <a
                                  href={msUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition"
                                >
                                  Mark Scheme
                                </a>
                              )}
                              {erUrl && (
                                <a
                                  href={erUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-white transition"
                                >
                                  Examiner Report
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'tutor' && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-[72vh]">
            <div className="p-4 bg-slate-900 text-white space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" /> Edexcel AI Study Tutor
                </h2>
                <select
                  value={aiProvider}
                  onChange={(e) => setAiProvider(e.target.value)}
                  className="text-[11px] bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200"
                >
                  <option value="gemini">Gemini</option>
                  <option value="openrouter">OpenRouter</option>
                </select>
              </div>

              <select
                value={tutorSubject}
                onChange={(e) => setTutorSubject(e.target.value)}
                className="w-full text-xs bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
              >
                {portalData.subjects.map((sub) => (
                  <option key={sub.Subject_ID} value={`${sub.Subject_Code} - ${sub.Subject_Name}`}>
                    {sub.Subject_Code} - {sub.Subject_Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
              {chatHistory.map((msg, idx) => (
                <div
                  key={idx}
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-auto bg-blue-600 text-white shadow-sm whitespace-pre-line'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-sm'
                  }`}
                >
                  {msg.role === 'user' ? (
                    msg.text
                  ) : (
                    <FormattedTutorMessage content={msg.text} />
                  )}
                </div>
              ))}

              {tutorLoading && (
                <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs text-slate-600">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                  Thinking...
                </div>
              )}
            </div>

            <form onSubmit={handleAskTutor} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                value={tutorQuestion}
                onChange={(e) => setTutorQuestion(e.target.value)}
                placeholder="Ask a question about this topic..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={tutorLoading || !tutorQuestion.trim()}
                className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                  {(portalData.student.fullName || 'S').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">{portalData.student.fullName}</h2>
                  <p className="text-xs text-slate-500">
                    ID: <span className="font-semibold text-slate-700">{portalData.student.studentId}</span> • Role:{' '}
                    <span className="font-semibold text-slate-700">{portalData.student.role || 'Student'}</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <p className="text-slate-400">Completed Lessons</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">{completedLessons.length}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <p className="text-slate-400">Allowed Subjects</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5 truncate">
                    {portalData.student.allowedSubjects || 'ALL'}
                  </p>
                </div>
              </div>
            </div>

            {isAdmin && (
              <div className="bg-white border border-amber-200 rounded-2xl p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600" /> Instructor Management Tools
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openQuizGenerator()}
                    className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" /> AI Quiz Generator
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMode('addStudent');
                      setAdminStatus('');
                      setAdminError('');
                      setShowAdminModal(true);
                    }}
                    className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" /> Teacher Admin Panel
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-center gap-2 transition"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        )}
      </main>

      {zoomedImage && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/90 flex flex-col items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomedImage.url}
            alt={zoomedImage.caption || 'Lesson diagram'}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[82vh] object-contain rounded-xl bg-white p-2 shadow-2xl"
          />
          {zoomedImage.caption && (
            <p className="text-xs text-slate-200 text-center mt-3 max-w-lg">
              {zoomedImage.caption}
            </p>
          )}
        </div>
      )}

      {showQuizGenModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" /> AI Quiz Generator
              </h3>
              <button
                type="button"
                onClick={() => setShowQuizGenModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGenerateQuiz} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Provider</label>
                  <select
                    value={genProvider}
                    onChange={(e) => setGenProvider(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <option value="gemini">Gemini</option>
                    <option value="openrouter">OpenRouter</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Questions (1–10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={genCount}
                    onChange={(e) => setGenCount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={genSubject}
                  onChange={(e) => setGenSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Lesson ID</label>
                <input
                  type="text"
                  required
                  value={genLessonId}
                  onChange={(e) => setGenLessonId(e.target.value)}
                  placeholder="e.g. 4CH1-L01"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Topic</label>
                <input
                  type="text"
                  required
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  placeholder="e.g. Ionic bonding and giant lattices"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>

              {genStatus && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  {genStatus}
                </div>
              )}

              <button
                type="submit"
                disabled={genLoading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                {genLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Generating Quizzes...
                  </>
                ) : (
                  'Generate & Save to Sheet'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {showAdminModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600" /> Teacher Admin Panel
              </h3>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAdminMode('addStudent');
                  setAdminStatus('');
                  setAdminError('');
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                  adminMode === 'addStudent'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> Add Student
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminMode('addLesson');
                  setAdminStatus('');
                  setAdminError('');
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                  adminMode === 'addLesson'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <BookPlus className="w-3.5 h-3.5" /> Publish Lesson
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminMode('addAnnouncement');
                  setAdminStatus('');
                  setAdminError('');
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                  adminMode === 'addAnnouncement'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" /> Notice
              </button>
            </div>

            <form onSubmit={handleAdminSubmit} className="space-y-3">
              {adminMode === 'addStudent' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Student ID</label>
                      <input
                        type="text"
                        required
                        value={newStudent.newStudentId}
                        onChange={(e) => {
                          setAdminError('');
                          setNewStudent({ ...newStudent, newStudentId: e.target.value });
                        }}
                        placeholder="e.g. STU002"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Access PIN</label>
                      <input
                        type="text"
                        required
                        value={newStudent.newPin}
                        onChange={(e) => setNewStudent({ ...newStudent, newPin: e.target.value })}
                        placeholder="e.g. 5678"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={newStudent.fullName}
                      onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
                      placeholder="Student full name"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Email</label>
                    <input
                      type="email"
                      value={newStudent.email}
                      onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                      placeholder="student@example.com"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Allowed Subjects</label>
                      <input
                        type="text"
                        value={newStudent.allowedSubjects}
                        onChange={(e) => setNewStudent({ ...newStudent, allowedSubjects: e.target.value })}
                        placeholder="ALL or 4CH1,4MA1"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Expiry Date</label>
                      <input
                        type="date"
                        value={newStudent.expiryDate}
                        onChange={(e) => setNewStudent({ ...newStudent, expiryDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </>
              ) : adminMode === 'addAnnouncement' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Type</label>
                      <select
                        value={newAnnouncement.type}
                        onChange={(e) => setNewAnnouncement({ ...newAnnouncement, type: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <option value="Announcement">Announcement</option>
                        <option value="Lesson">Lesson Update</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Subject ID</label>
                      <input
                        type="text"
                        value={newAnnouncement.subjectId}
                        onChange={(e) => setNewAnnouncement({ ...newAnnouncement, subjectId: e.target.value })}
                        placeholder="ALL or 4BS1, 4AC1"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Title</label>
                    <input
                      type="text"
                      required
                      value={newAnnouncement.title}
                      onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                      placeholder="e.g. 4BS1 June 2025 Past Papers Added"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Message</label>
                    <textarea
                      rows={2}
                      required
                      value={newAnnouncement.message}
                      onChange={(e) => setNewAnnouncement({ ...newAnnouncement, message: e.target.value })}
                      placeholder="Write update details for students..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Target Link (Optional)</label>
                      <input
                        type="url"
                        value={newAnnouncement.targetLink}
                        onChange={(e) => setNewAnnouncement({ ...newAnnouncement, targetLink: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Date</label>
                      <input
                        type="date"
                        value={newAnnouncement.createdAt}
                        onChange={(e) => setNewAnnouncement({ ...newAnnouncement, createdAt: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Lesson ID</label>
                      <input
                        type="text"
                        required
                        value={newLesson.lessonId}
                        onChange={(e) => setNewLesson({ ...newLesson, lessonId: e.target.value })}
                        placeholder="e.g. 4CH1-L02"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Subject ID</label>
                      <input
                        type="text"
                        required
                        value={newLesson.subjectId}
                        onChange={(e) => setNewLesson({ ...newLesson, subjectId: e.target.value })}
                        placeholder="e.g. 4CH1"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Unit / Topic</label>
                      <input
                        type="text"
                        value={newLesson.unitTopic}
                        onChange={(e) => setNewLesson({ ...newLesson, unitTopic: e.target.value })}
                        placeholder="e.g. Principles of Chemistry"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Lesson Title</label>
                      <input
                        type="text"
                        required
                        value={newLesson.lessonTitle}
                        onChange={(e) => setNewLesson({ ...newLesson, lessonTitle: e.target.value })}
                        placeholder="e.g. Covalent Bonding"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Duration (min)</label>
                      <input
                        type="number"
                        value={newLesson.durationMin}
                        onChange={(e) => setNewLesson({ ...newLesson, durationMin: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Video URL</label>
                      <input
                        type="url"
                        value={newLesson.videoUrl}
                        onChange={(e) => setNewLesson({ ...newLesson, videoUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Summary Notes</label>
                    <textarea
                      rows={2}
                      value={newLesson.summaryNotes}
                      onChange={(e) => setNewLesson({ ...newLesson, summaryNotes: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Examiner Tip</label>
                    <input
                      type="text"
                      value={newLesson.examinerTip}
                      onChange={(e) => setNewLesson({ ...newLesson, examinerTip: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>
                </>
              )}

              {adminError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{adminError}</span>
                </div>
              )}

              {adminStatus && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {adminStatus}
                </div>
              )}

              <button
                type="submit"
                disabled={adminLoading}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                {adminLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                  </>
                ) : adminMode === 'addStudent' ? (
                  'Add Student to Sheet'
                ) : adminMode === 'addAnnouncement' ? (
                  'Publish Announcement'
                ) : (
                  'Publish Lesson to Sheet'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-lg">
        <div className="max-w-2xl mx-auto grid grid-cols-4">
          {[
            { id: 'home', label: 'Subjects', icon: BookOpen },
            { id: 'papers', label: 'Papers', icon: FileText },
            { id: 'tutor', label: 'AI Tutor', icon: Sparkles },
            { id: 'profile', label: 'Profile', icon: User }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}