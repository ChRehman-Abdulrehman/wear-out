import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES } from '../src/categories.js';
import { buildStudioEntries, resolveTryOnConfig, slotEntriesByLayer } from '../src/lib/studio.js';

test('tracksuit resolves to top slot with a secondary bottom slot', () => {
  const product = {
    _id: 'p1',
    name: 'Black Tracksuit',
    category: 'Winter Wear',
    subcategory: 'tracksuits',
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

test('tracksuit builds two studio entries with the size and labels', () => {
  const product = {
    _id: 'p1',
    name: 'Black Tracksuit',
    category: 'Winter Wear',
    subcategory: 'tracksuits',
    image: '/uploads/track.jpg',
    tryOnAssetUrl: 'top.glb',
    tryOnBottomAssetUrl: 'bottom.glb',
  };
  const { entries } = buildStudioEntries(product, CATEGORIES, { size: 'M' });
  assert.equal(entries.length, 2);
  assert.deepEqual(entries.map((entry) => entry.slot), ['top', 'bottom']);
  assert.ok(entries.every((entry) => entry.trackSuit));
  assert.ok(entries.every((entry) => entry.size === 'M'));
  assert.equal(entries[0].categoryLabel, 'Winter Wear / Tracksuits');
  assert.equal(entries[0].productHref, '/product/p1/');
  assert.equal(entries[0].assetUrl, 'top.glb');
  assert.equal(entries[1].assetUrl, 'bottom.glb');
});

test('subcategories inherit try-on slot, layer and assets from the top category', () => {
  const hoodie = resolveTryOnConfig(
    { _id: 'p2', name: 'Fleece Hoodie', category: 'Winter Wear', subcategory: 'hoodies' },
    CATEGORIES
  );
  assert.equal(hoodie.supported, true);
  assert.equal(hoodie.slot, 'top');
  assert.equal(hoodie.layer, 3);
  assert.equal(hoodie.child?.slug, 'hoodies');

  const shirt = resolveTryOnConfig(
    {
      _id: 'p4',
      name: 'Graphic Tee',
      category: 'Shirts',
      subcategory: 't-shirts',
      subSubcategory: 'graphic-tees',
    },
    CATEGORIES
  );
  assert.equal(shirt.supported, true);
  assert.equal(shirt.slot, 'top');
  assert.equal(shirt.layer, 2);
  assert.equal(shirt.grandchild?.slug, 'graphic-tees');

  const inherited = buildStudioEntries(
    {
      _id: 'p5',
      name: 'Graphic Tee',
      category: 'Shirts',
      subcategory: 't-shirts',
      subSubcategory: 'graphic-tees',
    },
    CATEGORIES
  );
  assert.deepEqual(inherited.entries.map((entry) => entry.slot), ['top']);
  assert.equal(inherited.entries[0].categoryLabel, 'Shirts / T-Shirts / Graphic Tees');
  assert.equal(inherited.entries[0].subSubcategory, 'graphic-tees');
});

test('unsupported categories produce no entries', () => {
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
