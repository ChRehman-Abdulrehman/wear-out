const test = require('node:test');
const assert = require('node:assert/strict');
const JSZip = require('jszip');
const {
  ImportError,
  parseGoogleDocsLink,
  isAllowedExportUrl,
  fetchGoogleDocx,
  inspectDocxPackage,
  convertDocxToHtml,
  fitMetaDescription,
  buildDraft,
  importGoogleDoc,
} = require('../services/googleDocsImport');
const {
  cleanBlogContent,
  prepareImportedHtml,
  normalizeInternalHref,
  normalizeCloudinaryImageSrc,
} = require('../utils/blogHtml');

const DOC_ID = '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789';
const DOC_URL = `https://docs.google.com/document/d/${DOC_ID}/edit?usp=sharing`;
const PNGS = [
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=', 'base64'),
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'),
];

function pngDrawing(index) {
  return `<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="9525" cy="9525"/><wp:docPr id="${index}" name="Picture ${index}" descr="Imported image ${index}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="image${index}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${index + 2}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="9525" cy="9525"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

async function buildTestDocx({ title = 'Best Hoodies Guide', imageCount = 1 } = {}) {
  const zip = new JSZip();
  const imageMedia = [];
  const imageRels = [];
  for (let i = 1; i <= imageCount; i += 1) {
    imageMedia.push({ name: `word/media/image${i}.png`, data: PNGS[(i - 1) % PNGS.length] });
    imageRels.push(`<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${i}.png"/>`);
  }
  const drawings = Array.from({ length: imageCount }, (_, i) => pngDrawing(i + 1)).join('');
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>${title}</w:t></w:r></w:p>
    <w:p><w:r><w:t>Shop lightweight hoodies and half-zip sweatshirts for everyday streetwear in Pakistan. Compare fits, colours and prices before ordering with cash on delivery.</w:t></w:r></w:p>
    <w:p><w:hyperlink r:id="rId1"><w:r><w:t>phishing link</w:t></w:r></w:hyperlink><w:r><w:t xml:space="preserve"> and </w:t></w:r><w:hyperlink r:id="rId2"><w:r><w:t>shop hoodies</w:t></w:r></w:hyperlink></w:p>
    ${drawings}
    <w:p><w:r><w:t>&lt;script&gt;alert("x")&lt;/script&gt; visible text</w:t></w:r></w:p>
  </w:body>
</w:document>`;
  const documentRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://evil.example/phish" TargetMode="External"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://wearout.shop/hoodies/" TargetMode="External"/>
  ${imageRels.join('\n')}
</Relationships>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
</w:styles>`;
  zip.file('[Content_Types].xml', contentTypes);
  zip.file('_rels/.rels', rootRels);
  zip.file('word/document.xml', documentXml);
  zip.file('word/styles.xml', stylesXml);
  zip.file('word/_rels/document.xml.rels', documentRels);
  for (const media of imageMedia) zip.file(media.name, media.data);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

function mockFetchFor(buffer) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return new Response(buffer, {
      status: 200,
      headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
    });
  };
  return { fetchImpl, calls };
}

function makeUploader() {
  const calls = [];
  const uploadImage = async (file) => {
    calls.push(file);
    return {
      secure_url: `https://res.cloudinary.com/demo/image/upload/v1/wearout/blogs/${file.originalname}`,
      public_id: `wearout/blogs/${file.originalname}`,
    };
  };
  return { uploadImage, calls };
}

test('Google Docs links are strictly parsed', () => {
  const parsed = parseGoogleDocsLink(DOC_URL);
  assert.equal(parsed.id, DOC_ID);
  assert.equal(parsed.exportUrl, `https://docs.google.com/document/d/${DOC_ID}/export?format=docx`);
  assert.equal(parseGoogleDocsLink(`https://docs.google.com/document/u/0/d/${DOC_ID}/edit`).id, DOC_ID);

  const badLinks = [
    '',
    'not a url',
    `http://docs.google.com/document/d/${DOC_ID}/edit`,
    `https://docs.google.com.evil.example/document/d/${DOC_ID}/edit`,
    `https://user:pass@docs.google.com/document/d/${DOC_ID}/edit`,
    `https://docs.google.com:8443/document/d/${DOC_ID}/edit`,
    `https://docs.google.com/spreadsheets/d/${DOC_ID}/edit`,
    'https://docs.google.com/document/d/short/edit',
    `https://docs.google.com/document/d/${DOC_ID}/edit?x=${'a'.repeat(2100)}`,
  ];
  for (const link of badLinks) {
    assert.throws(() => parseGoogleDocsLink(link), (err) => err instanceof ImportError && err.status === 400);
  }
});

test('download redirects stay on Google hosts and responses are capped', async () => {
  assert.equal(isAllowedExportUrl(`https://docs.google.com/document/d/${DOC_ID}/export?format=docx`), true);
  assert.equal(isAllowedExportUrl('https://doc-0s-docs.googleusercontent.com/docs/abc'), true);
  assert.equal(isAllowedExportUrl('https://evil.example/file.docx'), false);
  assert.equal(isAllowedExportUrl('http://docs.google.com/document/d/x/export'), false);
  assert.equal(isAllowedExportUrl('https://127.0.0.1/file'), false);

  const exportUrl = `https://docs.google.com/document/d/${DOC_ID}/export?format=docx`;
  const visited = [];
  const buffer = await buildTestDocx();
  const fetchImpl = async (url) => {
    visited.push(url);
    if (visited.length === 1) {
      return new Response(null, { status: 302, headers: { location: 'https://doc-0s-docs.googleusercontent.com/docs/signed?x=1' } });
    }
    return new Response(buffer, { status: 200, headers: { 'content-type': 'application/octet-stream' } });
  };
  const downloaded = await fetchGoogleDocx(exportUrl, { fetchImpl });
  assert.equal(downloaded.equals(buffer), true);
  assert.equal(visited.length, 2);
  assert.equal(visited[1], 'https://doc-0s-docs.googleusercontent.com/docs/signed?x=1');

  let evilCalls = 0;
  await assert.rejects(
    fetchGoogleDocx(exportUrl, {
      fetchImpl: async () => {
        evilCalls += 1;
        return new Response(null, { status: 302, headers: { location: 'https://evil.example/file.docx' } });
      },
    }),
    (err) => err instanceof ImportError && err.status === 422
  );
  assert.equal(evilCalls, 1);

  await assert.rejects(
    fetchGoogleDocx(exportUrl, {
      fetchImpl: async () => new Response('<html>login</html>', { status: 200, headers: { 'content-type': 'text/html' } }),
    }),
    (err) => err instanceof ImportError && err.status === 422
  );

  await assert.rejects(
    fetchGoogleDocx(exportUrl, {
      fetchImpl: async () => new Response(Buffer.from('this is not a zip'), { status: 200, headers: { 'content-type': 'application/octet-stream' } }),
    }),
    (err) => err instanceof ImportError && err.status === 422
  );

  await assert.rejects(
    fetchGoogleDocx(exportUrl, {
      maxBytes: 100,
      fetchImpl: async () => new Response(Buffer.alloc(200), { status: 200, headers: { 'content-type': 'application/octet-stream' } }),
    }),
    (err) => err instanceof ImportError && err.status === 413
  );

  await assert.rejects(
    fetchGoogleDocx(exportUrl, {
      fetchImpl: async () => new Response(buffer, { status: 403, headers: { 'content-type': 'text/html' } }),
    }),
    (err) => err instanceof ImportError && err.status === 422
  );
});

test('DOCX archives are validated against oversized packages', async () => {
  const buffer = await buildTestDocx();
  const info = await inspectDocxPackage(buffer);
  assert.equal(info.entries >= 5, true);

  await assert.rejects(
    inspectDocxPackage(buffer, { maxUncompressedBytes: 100 }),
    (err) => err instanceof ImportError && err.status === 413
  );

  const zip = new JSZip();
  zip.file('hello.txt', 'not a docx');
  const notDocx = await zip.generateAsync({ type: 'nodebuffer' });
  await assert.rejects(
    inspectDocxPackage(notDocx),
    (err) => err instanceof ImportError && err.status === 422
  );
});

test('imported HTML removes unsafe links and media while preserving safe content', () => {
  const raw = `<h1>Unsafe <strong>Article</strong></h1>
    <p onclick="alert(1)">Intro <a href="https://evil.example/x">evil</a> <a href="javascript:alert(1)">js</a>
    <a href="https://wearout.shop/hoodies/?a=1#top">internal</a> <a href="/shoes/">relative</a></p>
    <script>alert('xss')</script><iframe src="https://evil.example/frame"></iframe>
    <form action="https://evil.example"><input name="x"></form>
    <p><img src="https://res.cloudinary.com/demo/image/upload/v1/wearout/blogs/a.png" alt="ok" onerror="alert(1)">
    <img src="https://evil.example/tracker.png" alt="bad"><img src="http://res.cloudinary.com/demo/image/upload/a.png"></p>`;
  const prepared = prepareImportedHtml(raw);
  assert.equal(prepared.title, 'Unsafe Article');
  assert.equal(/<h1/i.test(prepared.content), false);
  assert.equal(/script|iframe|onclick|onerror|javascript:|evil\.example|tracker\.png/i.test(prepared.content), false);
  assert.equal(prepared.content.includes('<a href="/hoodies/?a=1#top">internal</a>'), true);
  assert.equal(prepared.content.includes('<a href="/shoes/">relative</a>'), true);
  assert.equal(prepared.content.includes('<img src="https://res.cloudinary.com/demo/image/upload/v1/wearout/blogs/a.png" alt="ok" loading="lazy" />'), true);
  assert.equal(prepared.content.includes('<span>evil</span>'), true);

  assert.equal(normalizeInternalHref('//evil.example/x'), null);
  assert.equal(normalizeInternalHref('http://wearout.shop/hoodies/'), null);
  assert.equal(normalizeInternalHref('https://wearout.shop/hoodies/'), '/hoodies/');
  assert.equal(normalizeInternalHref('https://wearout.shop//evil.example/x'), null);
  assert.equal(normalizeInternalHref('https://wearout.shop/\\evil.example'), null);
  assert.equal(normalizeCloudinaryImageSrc('https://res.cloudinary.com/demo/image/upload/a.jpg'), 'https://res.cloudinary.com/demo/image/upload/a.jpg');
  assert.equal(normalizeCloudinaryImageSrc('https://res.cloudinary.com.evil.example/demo/image/upload/a.jpg'), null);
  assert.equal(normalizeCloudinaryImageSrc('data:image/png;base64,AAAA'), null);
  assert.equal(cleanBlogContent('<p><a href="https://evil.example">x</a><script>bad()</script></p>'), '<p><span>x</span></p>');
});

test('metadata helpers always produce safe 140-155 character descriptions', () => {
  const samples = ['', 'Short.', 'a'.repeat(139), 'b'.repeat(140), 'c'.repeat(155), 'd'.repeat(156), 'word '.repeat(100)];
  for (const sample of samples) {
    const meta = fitMetaDescription(sample);
    assert.equal(meta.length >= 140 && meta.length <= 155, true, `${sample.slice(0, 20)} -> ${meta.length}`);
  }
  const tiny = buildDraft('<h1>Hi</h1><p>Small note with enough text to make a draft excerpt and description for testing purposes.</p>');
  assert.equal(tiny.metaDescription.length >= 140 && tiny.metaDescription.length <= 155, true);
  assert.equal(tiny.published, false);
  assert.equal(tiny.title, 'Hi');
  assert.equal(tiny.slug, 'hi');
});

test('Google Doc converts headings, safe links, and Cloudinary images into a draft', async () => {
  const buffer = await buildTestDocx();
  const { fetchImpl, calls: fetchCalls } = mockFetchFor(buffer);
  const { uploadImage, calls: uploadCalls } = makeUploader();
  const result = await importGoogleDoc(DOC_URL, { fetchImpl, uploadImage });

  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].url, `https://docs.google.com/document/d/${DOC_ID}/export?format=docx`);
  assert.equal(fetchCalls[0].init.redirect, 'manual');
  assert.equal(uploadCalls.length, 1);
  assert.equal(uploadCalls[0].mimetype, 'image/png');
  assert.equal(uploadCalls[0].originalname, 'google-doc-image-1.png');

  const { draft, imageCount } = result;
  assert.equal(imageCount, 1);
  assert.equal(draft.title, 'Best Hoodies Guide');
  assert.equal(draft.slug, 'best-hoodies-guide');
  assert.equal(draft.published, false);
  assert.equal(draft.category, 'Streetwear');
  assert.deepEqual(draft.tags, []);
  assert.equal(draft.metaDescription.length >= 140 && draft.metaDescription.length <= 155, true);
  assert.equal(draft.excerpt.length > 50, true);
  assert.equal(draft.image, 'https://res.cloudinary.com/demo/image/upload/v1/wearout/blogs/google-doc-image-1.png');
  assert.equal(draft.content.includes('Best Hoodies Guide'), false);
  assert.equal(/<h1/i.test(draft.content), false);
  assert.equal(/<script|<iframe|evil\.example|javascript:|onerror=/i.test(draft.content), false);
  assert.equal(draft.content.includes('<a href="/hoodies/">shop hoodies</a>'), true);
  assert.equal(draft.content.includes('<span>phishing link</span>'), true);
  assert.equal(draft.content.includes('<img src="https://res.cloudinary.com/demo/image/upload/v1/wearout/blogs/google-doc-image-1.png"'), true);
  assert.equal(draft.content.includes('loading="lazy"'), true);
});

test('image limit stops imports with too many unique images', async () => {
  const buffer = await buildTestDocx({ imageCount: 2 });
  const { fetchImpl } = mockFetchFor(buffer);
  const { uploadImage, calls } = makeUploader();
  await assert.rejects(
    importGoogleDoc(DOC_URL, { fetchImpl, uploadImage, maxImages: 1 }),
    (err) => err instanceof ImportError && err.status === 422
  );
  assert.equal(calls.length, 1);
});

test('image uploader results must be Cloudinary HTTPS URLs', async () => {
  const buffer = await buildTestDocx();
  const { fetchImpl } = mockFetchFor(buffer);
  await assert.rejects(
    convertDocxToHtml(buffer, {
      uploadImage: async () => ({ secure_url: 'https://evil.example/image.png' }),
    }),
    (err) => err instanceof ImportError && err.status === 502
  );
  await assert.rejects(
    convertDocxToHtml(buffer, {
      uploadImage: async () => { throw new Error('cloudinary down'); },
    }),
    (err) => err instanceof ImportError && err.status === 502
  );
});
