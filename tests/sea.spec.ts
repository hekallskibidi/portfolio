import { test, expect } from '@playwright/test';
import { launch, step, toss, type Sea } from '../components/sea';

const run = (s: Sea, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) step(s, 1 / 60); };

test('the boat finds a cup behind it, drives there and counts it once', () => {
  const s = launch(), at = s.x;
  toss(s, 'cup', -4, 1.5); // the boat starts facing right
  run(s, 40);
  expect(s.reached).toBe(1);
  expect(s.x).toBeLessThan(at);
  expect(s.things).toEqual([]);
  expect(s.phase).toBe('scan');
});

test('a leaf is seen but never followed', () => {
  const s = launch(), { x, z } = s;
  toss(s, 'leaf', 2, 0);
  run(s, 40);
  expect([s.x, s.z, s.reached]).toEqual([x, z, 0]);
  expect(s.things[0].seen).toBe(true);
});

test('nobody waits longer than ten seconds, wherever the cup lands', () => {
  for (let i = 0; i < 24; i++) {
    const s = launch(), a = (i / 24) * Math.PI * 2;
    toss(s, 'cup', s.x + 2.5 * Math.sin(a), s.z + 2.5 * Math.cos(a));
    run(s, 10);
    expect(s.phase !== 'scan' || s.reached > 0, `cup at ${Math.round((a * 180) / Math.PI)} degrees`).toBe(true);
  }
});
