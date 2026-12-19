const crypto = require('crypto');
const JSZip = require('jszip');
const mammoth = require('mammoth');
const {
  MAX_BLOG_CONTENT_LENGTH,
  prepareImportedHtml,
  extractFirstImage,
} = require('../utils/blogHtml');

const MAX_DOCX_BYTES = 20 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 80 * 1024 * 1024;
const MAX_ZIP_ENTRY_BYTES = 16 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 1500;
const MAX_IMAGES = 10;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_RAW_HTML_CHARS = 600000;
const FETCH_TIMEOUT_MS = 15000;
const CONVERT_TIMEOUT_MS = 90000;
const UPLOAD_TIMEOUT_MS = 25000;
const MAX_REDIRECTS = 3;

const ALLOWED_EXPORT_HOSTS = new Set(['docs.google.com', 'drive.google.com']);
const IMAGE_TYPES = {
  'image/jpeg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/jpg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/pjpeg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/png': { ext: 'png', mime: 'image/png' },
  'image/gif': { ext: 'gif', mime: 'image/gif' },
  'image/webp': { ext: 'webp', mime: 'image/webp' },
};

class ImportError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ImportError';
    this.status = status;
    this.expose = true;
  }
}

function parseGoogleDocsLink(input) {
  if (typeof input !== 'string' || !input.trim()) {
    throw new ImportError(400, 'Paste a Google Docs link first.');
  }
  const raw = input.trim();
  if (raw.length > 2048) {
    throw new ImportError(400, 'That Google Docs link is too long.');
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new ImportError(400, 'That is not a valid Google Docs link.');
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    throw new ImportError(400, 'Use a standard https://docs.google.com document link.');
  }
  if (url.hostname.toLowerCase() !== 'docs.google.com') {
    throw new ImportError(400, 'Only docs.google.com document links can be imported.');
  }
  const match = /^\/document\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,128})(?:\/.*)?$/.exec(url.pathname);
  if (!match) {
    throw new ImportError(400, 'That link is not a Google Docs document. Open the document and copy its full URL.');
  }
  const id = match[1];
  return {
    id,
    exportUrl: `https://docs.google.com/document/d/${id}/export?format=docx`,
  };
}

function isAllowedExportUrl(value) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.hostname.toLowerCase() === 'localhost'
    ) {
      return false;
    }
    const host = url.hostname.toLowerCase();
    return ALLOWED_EXPORT_HOSTS.has(host) || host.endsWith('.googleusercontent.com');
  } catch {
    return false;
  }
}

function isZipSignature(buffer) {
  return Buffer.isBuffer(buffer) && buffer.length >= 4 &&
    buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
}

async function readResponseBody(response, maxBytes) {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new ImportError(413, 'The Google Doc is too large to import. Reduce the number or size of images and try again.');
  }
  if (!response.body) {
    throw new ImportError(422, 'Google Docs returned an empty response. Check that the document is public and try again.');
  }
  const chunks = [];
  let total = 0;
  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = Buffer.from(value);
      total += chunk.length;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new ImportError(413, 'The Google Doc is too large to import. Reduce the number or size of images and try again.');
      }
      chunks.push(chunk);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total);
}

async function fetchGoogleDocx(exportUrl, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const timeoutMs = options.timeoutMs || FETCH_TIMEOUT_MS;
  const maxBytes = options.maxBytes || MAX_DOCX_BYTES;
  if (!isAllowedExportUrl(exportUrl)) {
    throw new ImportError(400, 'Invalid Google Docs export URL.');
  }
  let current = exportUrl;
  let redirects = 0;

  while (true) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(current, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          Accept: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/octet-stream;q=0.9,*/*;q=0.1',
          'User-Agent': 'WearOutBlogImporter/1.0',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (response.body) await response.body.cancel().catch(() => {});
        if (!location) {
          throw new ImportError(422, 'Google Docs did not provide a download link for this document. Check that it is shared publicly.');
        }
        if (++redirects > MAX_REDIRECTS) {
          throw new ImportError(422, 'Google Docs redirected too many times. Check the document link and try again.');
        }
        let next;
        try {
          next = new URL(location, current).toString();
        } catch {
          throw new ImportError(422, 'Google Docs returned an invalid download redirect.');
        }
        if (!isAllowedExportUrl(next)) {
          throw new ImportError(422, 'This Google Doc is not publicly accessible. Share it as "Anyone with the link" (Viewer) and try again.');
        }
        current = next;
        continue;
      }

      if (response.status === 401 || response.status === 403 || response.status === 404) {
        if (response.body) await response.body.cancel().catch(() => {});
        throw new ImportError(422, 'Google Doc not found or not public. Share it as "Anyone with the link" (Viewer) and try again.');
      }
      if (response.status === 429) {
        if (response.body) await response.body.cancel().catch(() => {});
        throw new ImportError(503, 'Google Docs is temporarily rate-limiting downloads. Wait a minute and try again.');
      }
      if (!response.ok) {
        if (response.body) await response.body.cancel().catch(() => {});
        throw new ImportError(502, 'Google Docs could not export this document. Check the link and try again.');
      }

      const contentType = String(response.headers.get('content-type') || '').toLowerCase();
      const isErrorDocument = contentType.startsWith('text/') ||
        contentType.includes('application/json') ||
        /(?:^|[/+])xml(?:$|;)/.test(contentType);
      if (isErrorDocument) {
        if (response.body) await response.body.cancel().catch(() => {});
        throw new ImportError(422, 'This Google Doc is not publicly accessible. Share it as "Anyone with the link" (Viewer) and try again.');
      }

      const buffer = await readResponseBody(response, maxBytes);
      if (!isZipSignature(buffer)) {
        throw new ImportError(422, 'Google Docs did not return a readable Word document. Check that the link is a public Google Doc and try again.');
      }
      return buffer;
    } catch (err) {
      if (err instanceof ImportError) throw err;
      if (err.name === 'AbortError' || controller.signal.aborted) {
        throw new ImportError(504, 'Google Docs took too long to respond. Try again in a moment.');
      }
      throw new ImportError(502, 'Could not reach Google Docs. Check the server connection and try again.');
    } finally {
      clearTimeout(timer);
    }
  }
}

async function inspectDocxPackage(buffer, options = {}) {
  if (!isZipSignature(buffer)) {
    throw new ImportError(422, 'Google Docs did not return a readable Word document.');
  }
  const maxUncompressedBytes = options.maxUncompressedBytes || MAX_UNCOMPRESSED_BYTES;
  const maxEntryBytes = options.maxEntryBytes || MAX_ZIP_ENTRY_BYTES;
  const maxEntries = options.maxEntries || MAX_ZIP_ENTRIES;

  let zip;
  try {
    zip = await JSZip.loadAsync(buffer, { checkCRC32: false });
  } catch {
    throw new ImportError(422, 'The exported Google Doc could not be read. Make sure it is a standard Google Doc and try again.');
  }

  const files = Object.values(zip.files).filter((file) => !file.dir);
  if (files.length > maxEntries) {
    throw new ImportError(413, 'The Google Doc package contains too many files to import.');
  }
  let total = 0;
  for (const file of files) {
    const size = Number(file._data && file._data.uncompressedSize);
    if (!Number.isFinite(size) || size < 0 || size > maxEntryBytes) {
      throw new ImportError(413, 'The Google Doc contains a file that is too large to import.');
    }
    total += size;
    if (total > maxUncompressedBytes) {
      throw new ImportError(413, 'The Google Doc is too large to import. Reduce the number or size of images and try again.');
    }
  }
  if (!zip.file('word/document.xml') || !zip.file('[Content_Types].xml')) {
    throw new ImportError(422, 'The exported file is not a valid Google Doc document.');
  }
  return { entries: files.length, uncompressedBytes: total };
}

function normalizeImageType(declared) {
  const base = String(declared || '').toLowerCase().split(';')[0].trim();
  return IMAGE_TYPES[base] ? IMAGE_TYPES[base].mime : null;
}

function sniffImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) return 'image/png';
  if (buffer.slice(0, 6).toString('ascii') === 'GIF87a' || buffer.slice(0, 6).toString('ascii') === 'GIF89a') return 'image/gif';
  if (
    buffer.slice(0, 4).toString('ascii') === 'RIFF' &&
    buffer.slice(8, 12).toString('ascii') === 'WEBP'
  ) return 'image/webp';
  return null;
}

function withTimeout(promise, ms, timeoutError) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(timeoutError);
    }, ms);
    Promise.resolve(promise).then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function convertDocxToHtml(buffer, options = {}) {
  const uploadImage = options.uploadImage;
  if (typeof uploadImage !== 'function') {
    throw new Error('uploadImage is required');
  }
  const maxImages = options.maxImages || MAX_IMAGES;
  const maxImageBytes = options.maxImageBytes || MAX_IMAGE_BYTES;
  const uploaded = new Map();
  let uploadCount = 0;

  const convertImage = mammoth.images.imgElement(async (image) => {
    const contentType = normalizeImageType(image.contentType);
    if (!contentType) {
      throw new ImportError(422, 'The Google Doc contains an unsupported image format. Use JPG, PNG, GIF or WebP images.');
    }
    const raw = await image.read();
    const imageBuffer = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
    if (!imageBuffer.length) {
      throw new ImportError(422, 'The Google Doc contains an empty image.');
    }
    if (imageBuffer.length > maxImageBytes) {
      throw new ImportError(413, 'Each image in the Google Doc must be 8 MB or smaller. Compress or resize the images and try again.');
    }
    const sniffed = sniffImageType(imageBuffer);
    if (!sniffed || sniffed !== contentType) {
      throw new ImportError(422, 'The Google Doc contains an image that is not a valid JPG, PNG, GIF or WebP file.');
    }

    const digest = crypto.createHash('sha256').update(imageBuffer).digest('hex');
    const cacheKey = `${contentType}:${digest}`;
    if (uploaded.has(cacheKey)) return { src: uploaded.get(cacheKey) };
    if (uploaded.size >= maxImages) {
      throw new ImportError(422, `Google Doc contains more than ${maxImages} images. Remove or combine some images and try again.`);
    }

    const ext = IMAGE_TYPES[contentType].ext;
    const mime = IMAGE_TYPES[contentType].mime;
    const file = {
      buffer: imageBuffer,
      mimetype: mime,
      originalname: `google-doc-image-${uploaded.size + 1}.${ext}`,
      size: imageBuffer.length,
    };
    let result;
    try {
      result = await withTimeout(
        Promise.resolve().then(() => uploadImage(file)),
        UPLOAD_TIMEOUT_MS,
        new ImportError(504, 'An image upload took too long. Please try again.')
      );
    } catch (err) {
      if (err instanceof ImportError) throw err;
      throw new ImportError(502, 'Could not upload an image from the Google Doc. Please try again.');
    }
    const src = String(result && result.secure_url || '');
    if (!/^https:\/\/res\.cloudinary\.com\/[a-z0-9_-]+\/image\/upload\//i.test(src)) {
      throw new ImportError(502, 'Image upload did not return a safe Cloudinary URL. Please try again.');
    }
    uploaded.set(cacheKey, src);
    uploadCount += 1;
    return { src };
  });

  let result;
  try {
    result = await withTimeout(
      mammoth.convertToHtml(
        { buffer },
        {
          convertImage,
          ignoreEmptyParagraphs: true,
          includeDefaultStyleMap: true,
          externalFileAccess: false,
        }
      ),
      CONVERT_TIMEOUT_MS,
      new ImportError(504, 'Google Doc conversion took too long. Please try again.')
    );
  } catch (err) {
    if (err instanceof ImportError) throw err;
    throw new ImportError(422, 'The Google Doc could not be converted. Make sure it is a standard Google Doc and try again.');
  }
  if (!result || typeof result.value !== 'string') {
    throw new ImportError(422, 'The Google Doc could not be converted.');
  }
  const conversionErrors = (result.messages || []).filter((message) => message.type === 'error');
  if (conversionErrors.length > 0) {
    const first = conversionErrors.find((message) => message.error instanceof ImportError);
    if (first) throw first.error;
    throw new ImportError(422, 'An image in the Google Doc could not be imported. Use JPG, PNG, GIF or WebP images under 8 MB and try again.');
  }
  if (result.value.length > MAX_RAW_HTML_CHARS) {
    throw new ImportError(413, 'The Google Doc content is too long to import. Shorten the article and try again.');
  }
  return { html: result.value, imageCount: uploadCount };
}

function clampText(value, max, ellipsis = true) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  let cut = text.slice(0, ellipsis ? max - 1 : max);
  const space = cut.lastIndexOf(' ');
  if (space > Math.floor(max * 0.5)) cut = cut.slice(0, space);
  cut = cut.replace(/[\s,;:.!?\-–—]+$/, '');
  return ellipsis ? `${cut}…` : cut;
}

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

function fitMetaDescription(value) {
  const pads = [
    ' Read more on the Wear Out blog for style guides and shopping tips in Pakistan.',
    ' Shop streetwear with cash on delivery across Pakistan.',
  ];
  let text = String(value || '').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 3 && text.length < 140; i += 1) {
    text += pads[i % pads.length];
  }
  if (text.length > 155) {
    let cut = text.slice(0, 154);
    const space = cut.lastIndexOf(' ');
    if (space >= 130) cut = cut.slice(0, space);
    cut = cut.replace(/[\s,;:.!?\-–—…]+$/, '');
    if (cut.length < 139) cut = text.slice(0, 154).replace(/[\s,;:.!?\-–—…]+$/, '');
    text = `${cut}.`.slice(0, 155);
  }
  return text;
}

function buildDraft(rawHtml, options = {}) {
  const { title: headingTitle, content, plainText } = prepareImportedHtml(rawHtml);
  if (content.length > MAX_BLOG_CONTENT_LENGTH) {
    throw new ImportError(413, 'The Google Doc content is too long to import. Shorten the article and try again.');
  }
  if (!plainText) {
    throw new ImportError(422, 'The Google Doc is empty. Add article text and try again.');
  }
  const title = clampText(headingTitle || plainText, 120, false) || 'Wear Out Blog Post';
  const excerpt = clampText(plainText, 180);
  const metaDescription = fitMetaDescription(excerpt);
  const slug = slugify(title) || `wear-out-blog-${Date.now().toString(36)}`;
  const image = extractFirstImage(content) || (options.featuredImage || '');
  return {
    title,
    slug,
    excerpt,
    metaDescription,
    content,
    image,
    category: options.category || 'Streetwear',
    tags: [],
    published: false,
  };
}

async function importGoogleDoc(documentLink, options = {}) {
  const { exportUrl } = parseGoogleDocsLink(documentLink);
  const buffer = await fetchGoogleDocx(exportUrl, options);
  await inspectDocxPackage(buffer, options);
  const { html, imageCount } = await convertDocxToHtml(buffer, options);
  const draft = buildDraft(html, { category: options.category });
  return { draft, imageCount };
}

module.exports = {
  ImportError,
  MAX_DOCX_BYTES,
  MAX_UNCOMPRESSED_BYTES,
  MAX_IMAGES,
  MAX_IMAGE_BYTES,
  parseGoogleDocsLink,
  isAllowedExportUrl,
  fetchGoogleDocx,
  inspectDocxPackage,
  normalizeImageType,
  sniffImageType,
  convertDocxToHtml,
  fitMetaDescription,
  slugify,
  buildDraft,
  importGoogleDoc,
};
