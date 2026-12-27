import test from 'node:test';
import assert from 'node:assert/strict';
import { lettering, supports, defaultText } from '../ink/pen.mjs';

test('the default greeting uses one continuous stroke per word', () => {
  assert.equal(defaultText, 'hello world');
  const {lines, total} = lettering(defaultText);
  assert.equal(lines.length, 2);
  assert.ok(lines[0].stop < lines[1].start);
  assert.equal(lines[1].stop, total);
});

test('typed letters and digits trace finite, ordered paths', () => {
  for (const c of "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?-_'&@") {
    assert.ok(supports(c), c);
    const path = lettering(c);
    assert.ok(path.total > 0, c);
    for (const {points} of path.lines) {
      for (const [i, [x,y,n]] of points.entries()) {
        assert.ok(Number.isFinite(x + y + n), c);
        assert.ok(!i || n > points[i - 1][2], c);
      }
    }
  }
  assert.throws(() => lettering('你好'), /手写板/);
  assert.throws(() => lettering('  '));
});

test('handwritten dots, repeated points and pen lifts are preserved', () => {
  const path = lettering('', [[[5,5], [5,5], [8,9]], [[12,12]]]);
  assert.equal(path.lines.length, 2);
  assert.equal(path.lines[0].len, 5);
  assert.equal(path.lines[0].points.length, 2);
  assert.ok(path.lines[1].start > path.lines[0].stop);
  assert.ok(path.lines[1].stop > path.lines[1].start);
});
