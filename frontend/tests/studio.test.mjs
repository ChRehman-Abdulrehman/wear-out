import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES } from '../src/categories.js';
import { buildStudioEntries, resolveTryOnConfig, slotEntriesByLayer } from '../src/lib/studio.js';

test('track suit resolves to top slot with a secondary bottom slot', () => {
  const product = {
    _id: 'p1',
    name: 'Black Track Suit',
    category: 'Shirts',
    subcategory: 'track-suit',
    image: '/uploads/track.jpg',
    tryOnAssetUrl: 'https://cdn.example/track-top.glb',
    tryOnBottomAssetUrl: 'https://cdn.example/track-bottom.glb',
  };
  const config = resolveTryOnConfig(product, CATEGORIES);
  assert.equal(config.supported, true);
  assert.equal(config.slot, 'top');
  assert.equal(config.layer, 1);
  assert.equal(config.secondarySlot, 'bottom');
  assert.equal(config.assetUrl, 'https://cdn.example/track-top.glb');
  assert.equal(config.bottomAssetUrl, 'https://cdn.example/track-bottom.glb');
});

test('track suit builds two studio entries with the size and labels', () => {
  const product = {
    _id: 'p1',
    name: 'Black Track Suit',
    category: 'Shirts',
    subcategory: 'track-suit',
    image: '/uploads/track.jpg',
    tryOnAssetUrl: 'top.glb',
    tryOnBottomAssetUrl: 'bottom.glb',
  };
  const { entries } = buildStudioEntries(product, CATEGORIES, { size: 'M' });
  assert.equal(entries.length, 2);
  assert.deepEqual(entries.map((entry) => entry.slot), ['top', 'bottom']);
  assert.ok(entries.every((entry) => entry.trackSuit));
  assert.ok(entries.every((entry) => entry.size === 'M'));
  assert.equal(entries[0].categoryLabel, 'Hoodies / Track Suit');
  assert.equal(entries[0].productHref, '/product/p1/');
  assert.equal(entries[0].assetUrl, 'top.glb');
  assert.equal(entries[1].assetUrl, 'bottom.glb');
});

test('single-slot categories produce one entry and unsupported categories produce none', () => {
  const hoodie = buildStudioEntries({ _id: 'p2', name: 'Fleece Hoodie', category: 'Shirts', subcategory: 'fleece' }, CATEGORIES);
  assert.deepEqual(hoodie.entries.map((entry) => entry.slot), ['top']);

  const unstitch = buildStudioEntries({ _id: 'p3', name: 'Unstitched Fabric', category: 'Un Stitch' }, CATEGORIES);
  assert.equal(unstitch.config.supported, false);
  assert.equal(unstitch.entries.length, 0);
});

test('slotEntriesByLayer orders outfit pieces by layer', () => {
  const outfit = {
    top: { name: 'Jacket', layer: 3 },
    shoes: { name: 'Runners', layer: 1 },
    bottom: { name: 'Jeans', layer: 1 },
  };
  assert.deepEqual(slotEntriesByLayer(outfit).map((entry) => entry.slot), ['bottom', 'shoes', 'top']);
  assert.deepEqual(slotEntriesByLayer({}), []);
});
