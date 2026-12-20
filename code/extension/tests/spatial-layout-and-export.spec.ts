import { test, expect } from '@playwright/test';
import { compute2DSpatialLayout } from '../src/layout/umap';
import { extractPdfFromBuffer } from '../src/extraction/pdf';

test('Unit: compute2DSpatialLayout projects embeddings and resolves collisions', async () => {
  const dim = 384;
  // Create 3 vectors: vector 0 and 1 are semantically close, vector 2 is orthogonal/distant
  const v0 = new Float32Array(dim);
  const v1 = new Float32Array(dim);
  const v2 = new Float32Array(dim);

  for (let i = 0; i < dim; i++) {
    v0[i] = Math.sin(i * 0.1);
    v1[i] = Math.sin(i * 0.1) + (Math.random() * 0.05); // Very close to v0
    v2[i] = Math.cos(i * 0.1); // Orthogonal / distant
  }

  // Normalize
  const norm0 = Math.hypot(...v0);
  const norm1 = Math.hypot(...v1);
  const norm2 = Math.hypot(...v2);
  for (let i = 0; i < dim; i++) {
    v0[i] /= norm0;
    v1[i] /= norm1;
    v2[i] /= norm2;
  }

  const items = [
    { id: 'item-0', vector: v0 },
    { id: 'item-1', vector: v1 },
    { id: 'item-2', vector: v2 },
  ];

  const positions = compute2DSpatialLayout(items, {
    canvasWidth: 1000,
    canvasHeight: 800,
    iterations: 60,
    minCardDistance: 160,
  });

  expect(positions.size).toBe(3);
  const p0 = positions.get('item-0')!;
  const p1 = positions.get('item-1')!;
  const p2 = positions.get('item-2')!;

  expect(p0).toBeDefined();
  expect(p1).toBeDefined();
  expect(p2).toBeDefined();

  // Cards must satisfy collision distance constraint (minCardDistance)
  const dist01 = Math.hypot(p0.x - p1.x, p0.y - p1.y);
  const dist02 = Math.hypot(p0.x - p2.x, p0.y - p2.y);
  const dist12 = Math.hypot(p1.x - p2.x, p1.y - p2.y);

  expect(dist01).toBeGreaterThanOrEqual(130);
  expect(dist02).toBeGreaterThanOrEqual(130);
  expect(dist12).toBeGreaterThanOrEqual(130);
});

test('reads compressed PDF pages and rejects image-only documents', async ({ page }) => {
  await page.setContent('<p style="break-after:page">First research finding</p><p>Second research finding</p>');
  const doc = await extractPdfFromBuffer(await page.pdf());
  expect(doc.blocks.map(b => [b.page, b.text])).toEqual([
    [1, 'First research finding'], [2, 'Second research finding'],
  ]);
  await page.setContent('<canvas></canvas>');
  await expect(extractPdfFromBuffer(await page.pdf())).rejects.toThrow('No selectable text');
});

test('UMAP preserves pinned positions and is repeatable', () => {
  const items = Array.from({ length: 12 }, (_, i) => ({
    id: String(i), pinned: i === 0, position: { x: 250, y: 200 },
    vector: Float32Array.of(Math.cos(i), Math.sin(i)),
  }));
  const result = compute2DSpatialLayout(items);
  expect(result.get('0')).toEqual(items[0].position);
  expect(result).toEqual(compute2DSpatialLayout(items));
  for (const point of result.values()) expect(Number.isFinite(point.x + point.y)).toBe(true);
});
