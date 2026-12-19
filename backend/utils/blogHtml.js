const sanitizeHtml = require('sanitize-html');

const MAX_BLOG_CONTENT_LENGTH = 250000;
const INTERNAL_HOSTS = new Set(['wearout.shop', 'www.wearout.shop']);

const ALLOWED_TAGS = [
  'p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's',
  'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'figure', 'figcaption',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'code', 'pre', 'span',
];

const ALLOWED_ATTRIBUTES = {
  a: ['href'],
  img: ['src', 'alt', 'loading'],
  ol: ['start'],
  td: ['colspan', 'rowspan'],
  th: ['colspan', 'rowspan'],
};

const NON_TEXT_TAGS = [
  'script', 'style', 'textarea', 'option', 'noscript', 'iframe',
  'object', 'embed', 'template', 'svg', 'math', 'form', 'input',
  'button', 'select', 'canvas',
];

function normalizeInternalHref(value) {
  const href = String(value || '').trim();
  if (!href || href.length > 2000 || /[\u0000-\u001F\u007F\\]/.test(href)) return null;
  if (href.startsWith('#')) return href.length > 1 ? href : null;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  try {
    const url = new URL(href);
    if (
      url.protocol !== 'https:' ||
      !INTERNAL_HOSTS.has(url.hostname.toLowerCase()) ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }
    const relative = `${url.pathname}${url.search}${url.hash}`;
    if (!relative.startsWith('/') || relative.startsWith('//') || /[\u0000-\u001F\u007F\\]/.test(relative)) {
      return null;
    }
    return relative;
  } catch {
    return null;
  }
}

function normalizeCloudinaryImageSrc(value) {
  const src = String(value || '').trim();
  if (!src || src.length > 2000) return null;
  try {
    const url = new URL(src);
    if (
      url.protocol !== 'https:' ||
      url.hostname.toLowerCase() !== 'res.cloudinary.com' ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }
    if (!/^\/[a-z0-9_-]+\/image\/upload\//i.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

function cleanAlt(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 200);
}

function sanitizeBlogHtml(input, { allowH1 = false } = {}) {
  const tags = allowH1 ? [...ALLOWED_TAGS, 'h1'] : ALLOWED_TAGS;
  return sanitizeHtml(String(input || ''), {
    allowedTags: tags,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    allowedSchemes: ['https'],
    allowedSchemesByTag: { a: ['https'], img: ['https'] },
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    nonTextTags: NON_TEXT_TAGS,
    transformTags: {
      a: (tagName, attribs) => {
        const href = normalizeInternalHref(attribs.href);
        return href ? { tagName: 'a', attribs: { href } } : { tagName: 'span', attribs: {} };
      },
      img: (tagName, attribs) => {
        const src = normalizeCloudinaryImageSrc(attribs.src);
        if (!src) return { tagName: 'span', attribs: {} };
        return { tagName: 'img', attribs: { src, alt: cleanAlt(attribs.alt), loading: 'lazy' } };
      },
    },
  });
}

function decodeEntities(value) {
  return String(value || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    const lower = entity.toLowerCase();
    if (lower === 'amp') return '&';
    if (lower === 'lt') return '<';
    if (lower === 'gt') return '>';
    if (lower === 'quot') return '"';
    if (lower === 'apos' || lower === 'nbsp') return lower === 'nbsp' ? ' ' : "'";
    if (lower.startsWith('#x')) {
      const code = parseInt(lower.slice(2), 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    if (lower.startsWith('#')) {
      const code = parseInt(lower.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    return match;
  });
}

function plainTextFromHtml(value) {
  return decodeEntities(
    String(value || '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(p|div|h\d|li|tr|blockquote|figure|figcaption)>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function extractFirstImage(html) {
  const match = /<img\b[^>]*\bsrc="([^"]+)"/i.exec(String(html || ''));
  if (!match) return '';
  return normalizeCloudinaryImageSrc(decodeEntities(match[1])) || '';
}

function prepareImportedHtml(rawHtml) {
  const firstPass = sanitizeBlogHtml(rawHtml, { allowH1: true });
  const h1Match = /<h1>([\s\S]*?)<\/h1>/i.exec(firstPass);
  let title = '';
  let withoutTitle = firstPass;
  if (h1Match) {
    title = plainTextFromHtml(h1Match[1]);
    withoutTitle = firstPass.replace(h1Match[0], '');
  }
  const demoted = withoutTitle.replace(/<h1>/gi, '<h2>').replace(/<\/h1>/gi, '</h2>');
  const content = sanitizeBlogHtml(demoted).trim();
  return { title, content, plainText: plainTextFromHtml(content) };
}

function cleanBlogContent(html) {
  return sanitizeBlogHtml(html);
}

module.exports = {
  MAX_BLOG_CONTENT_LENGTH,
  cleanBlogContent,
  sanitizeBlogHtml,
  prepareImportedHtml,
  plainTextFromHtml,
  extractFirstImage,
  normalizeInternalHref,
  normalizeCloudinaryImageSrc,
};
