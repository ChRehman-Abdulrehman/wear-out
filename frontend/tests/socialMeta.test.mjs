import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSocialMeta,
  DEFAULT_SOCIAL_IMAGE,
  normalizePageUrl,
  normalizeSocialImage,
} from '../src/lib/socialMeta.mjs';

test('buildSocialMeta returns complete default social preview tags', () => {
  const meta = buildSocialMeta({
    title: '  Premium Streetwear in Pakistan | Wear Out  ',
    description: 'Short description.',
    url: '/',
  });

  assert.equal(meta.title, 'Premium Streetwear in Pakistan | Wear Out');
  assert.equal(meta.url, 'https://wearout.shop/');
  assert.equal(meta.type, 'website');
  assert.equal(meta.siteName, 'Wear Out');
  assert.equal(meta.locale, 'en_US');
  assert.equal(meta.image, DEFAULT_SOCIAL_IMAGE);
  assert.equal(meta.imageWidth, 1200);
  assert.equal(meta.imageHeight, 630);
  assert.equal(meta.imageType, 'image/jpeg');
  assert.equal(meta.imageAlt, meta.title);
  assert.equal(meta.twitterCard, 'summary_large_image');
  assert.ok(meta.description.length >= 140 && meta.description.length <= 155);
});

test('normalizePageUrl adds trailing slashes, keeps queries and removes hashes', () => {
  assert.equal(normalizePageUrl('/about'), 'https://wearout.shop/about/');
  assert.equal(normalizePageUrl('/about/'), 'https://wearout.shop/about/');
  assert.equal(normalizePageUrl('/search?q=hoodies#results'), 'https://wearout.shop/search/?q=hoodies');
  assert.equal(normalizePageUrl('https://wearout.shop/product/abc'), 'https://wearout.shop/product/abc/');
  assert.equal(normalizePageUrl(''), 'https://wearout.shop/');
});

test('normalizeSocialImage converts Cloudinary assets to absolute JPEG social images', () => {
  const meta = normalizeSocialImage(
    'https://res.cloudinary.com/demo/image/upload/v1700000000/wearout/hoodie.jpg'
  );
  assert.equal(
    meta.url,
    'https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto,w_1200/v1700000000/wearout/hoodie.jpg'
  );
  assert.equal(meta.type, 'image/jpeg');
  assert.equal(meta.width, undefined);
  assert.equal(meta.height, undefined);
});

test('normalizeSocialImage preserves existing transforms and upgrades Cloudinary to HTTPS', () => {
  const transformed = normalizeSocialImage(
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800/v1/hoodie.webp'
  );
  assert.equal(
    transformed.url,
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800/v1/hoodie.webp'
  );

  const insecure = normalizeSocialImage('http://res.cloudinary.com/demo/image/upload/v1/hoodie.jpg');
  assert.ok(insecure.url.startsWith('https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto,w_1200/'));
});

test('normalizeSocialImage resolves local assets and uploads to absolute URLs', () => {
  assert.equal(normalizeSocialImage('/assets/logo.png').url, 'https://wearout.shop/assets/logo.png');
  assert.equal(normalizeSocialImage('/assets/logo.png').type, 'image/png');
  assert.equal(normalizeSocialImage('uploads/hoodie.webp').url, 'https://wearout.shop/uploads/hoodie.webp');
  assert.equal(normalizeSocialImage('uploads/hoodie.webp').type, 'image/webp');
  assert.equal(normalizeSocialImage('hoodie.jpg').url, 'https://wearout.shop/uploads/hoodie.jpg');
});

test('buildSocialMeta keeps article and product types and supports custom alt text', () => {
  const article = buildSocialMeta({
    title: 'Hoodie Styling Guide',
    description: 'A practical guide.',
    url: '/blog/hoodie-styling-guide',
    image: '/assets/logo.webp',
    imageAlt: 'Hoodie styling at Wear Out',
    type: 'article',
  });
  assert.equal(article.type, 'article');
  assert.equal(article.image, 'https://wearout.shop/assets/logo.webp');
  assert.equal(article.imageAlt, 'Hoodie styling at Wear Out');

  const product = buildSocialMeta({
    title: 'Black Hoodie',
    url: '/product/123/',
    type: 'product',
  });
  assert.equal(product.type, 'product');
  assert.equal(product.imageAlt, 'Black Hoodie');
});

test('category and legacy home types normalize to the Open Graph website type', () => {
  assert.equal(buildSocialMeta({ title: 'Hoodies', url: '/hoodies/', type: 'category' }).type, 'website');
  assert.equal(buildSocialMeta({ title: 'Home', url: '/', type: 'home' }).type, 'website');
});
