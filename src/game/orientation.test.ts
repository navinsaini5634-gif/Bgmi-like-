import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLandscapeStage,
  computeNormalizedLandscapeX,
  transformPointerDelta,
} from './orientation';

test('portrait mobile viewport rotates into full landscape stage', () => {
  const stage = computeLandscapeStage(390, 844);
  assert.equal(stage.isRotated, true);
  assert.equal(stage.width, 844);
  assert.equal(stage.height, 390);
  assert.equal(stage.isCompact, true);
});

test('desktop landscape viewport stays unrotated native stage', () => {
  const stage = computeLandscapeStage(1440, 900);
  assert.equal(stage.isRotated, false);
  assert.equal(stage.width, 1440);
  assert.equal(stage.height, 900);
  assert.equal(stage.isCompact, false);
});

test('rotated pointer delta maps physical swipe directions to landscape axes', () => {
  // Swiping physically rightward (+X) on portrait phone = UP (-Y) in 90deg CW landscape
  const pushUp = transformPointerDelta(30, 0, true);
  assert.equal(pushUp.dx, 0);
  assert.equal(pushUp.dy, -30);

  // Swiping physically downward (+Y) on portrait phone = RIGHT (+X) in 90deg CW landscape
  const pushRight = transformPointerDelta(0, 40, true);
  assert.equal(pushRight.dx, 40);
  assert.equal(pushRight.dy, 0);

  // Unrotated passes through unchanged
  const native = transformPointerDelta(15, -20, false);
  assert.equal(native.dx, 15);
  assert.equal(native.dy, -20);
});

test('normalized landscape X uses vertical span when rotated 90deg CW', () => {
  const rect = { left: 0, top: 0, width: 390, height: 844 };
  // Near physical top => landscape left edge (0)
  assert.equal(computeNormalizedLandscapeX(200, 0, rect, true), 0);
  // Physical middle => landscape center (0.5)
  assert.equal(computeNormalizedLandscapeX(200, 422, rect, true), 0.5);
  // Physical bottom => landscape right edge (1)
  assert.equal(computeNormalizedLandscapeX(200, 844, rect, true), 1);
});
