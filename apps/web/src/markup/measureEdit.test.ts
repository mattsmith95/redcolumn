import assert from 'node:assert/strict';
import test from 'node:test';
import { measureResizeFactor } from './measureEdit.ts';

const close = (actual: number | null, expected: number) => {
  assert.ok(actual !== null, 'expected a factor');
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
};

test('a length grows by the ratio of the typed value to the one it reads', () => {
  // Reads 2 m; typed 3 (metres, the page unit): 3 / 2 = 1.5.
  close(measureResizeFactor('length', 2, '3', 'm'), 1.5);
  // Shrinking works the same way: 2 m to 0.5 m is a quarter.
  close(measureResizeFactor('length', 2, '0.5', 'm'), 0.25);
});

test('a length can be typed in another unit', () => {
  // Reads 2 m; 2500mm is 2.5 m, so 2.5 / 2 = 1.25.
  close(measureResizeFactor('length', 2, '2500mm', 'm'), 1.25);
  // Reads 10 ft; 12' 6" is 12.5 ft, so 12.5 / 10 = 1.25.
  close(measureResizeFactor('length', 10, `12' 6"`, 'ft'), 1.25);
});

test('an area or a volume grows by the square root, as its plan does', () => {
  // Reads 25 m²; typed 100: the area is 4 times, so each side doubles.
  close(measureResizeFactor('area', 25, '100', 'm'), 2);
  // The units shown may follow the number.
  close(measureResizeFactor('area', 25, '100 m²', 'm'), 2);
  // Reads 8 m³; typed 2: a quarter of the volume, so the plan's sides halve (the depth stays).
  close(measureResizeFactor('volume', 8, '2', 'm'), 0.5);
});

test('no factor for text that is not a value above zero', () => {
  for (const typed of ['', 'abc', '0', '-2', '0mm']) assert.equal(measureResizeFactor('length', 2, typed, 'm'), null, typed);
  for (const typed of ['', 'abc', '0', '-4']) assert.equal(measureResizeFactor('area', 25, typed, 'm'), null, typed);
});

test('no factor for counts and angles, or a measurement that reads nothing yet', () => {
  assert.equal(measureResizeFactor('count', 3, '4', 'm'), null);
  assert.equal(measureResizeFactor('angle', 30, '45', 'm'), null);
  assert.equal(measureResizeFactor('length', 0, '2', 'm'), null);
});
