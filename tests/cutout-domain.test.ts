import { expect, it } from 'vitest';
import { partOf, plainMessage } from '../src/cutout-domain';
it('shows people the sentence, not the native wrapping', () => {
  expect(plainMessage(new Error('UnexpectedException: Kıyafet kişiden ayrılamadı. Tekrar dene. (at ExpoModulesCore/AsyncFunctionDefinition.swift:126)'), 'x')).toBe('Kıyafet kişiden ayrılamadı. Tekrar dene.');
  expect(plainMessage(new Error("Calling the 'removeBackground' function has failed\n→ Caused by: Ürün ayrılamadı."), 'x')).toBe('Ürün ayrılamadı.');
  expect(plainMessage(new Error('The operation couldn’t be completed.'), 'Olmadı.')).toBe('Olmadı.');
  expect(plainMessage(undefined, 'Olmadı.')).toBe('Olmadı.');
});
it('knows what can be taken off a person', () => {
  expect(partOf('Dış giyim')).toBe('upper'); expect(partOf('Altlar')).toBe('lower'); expect(partOf('Elbiseler')).toBe('all'); expect(partOf('Ayakkabılar')).toBe('object');
});
