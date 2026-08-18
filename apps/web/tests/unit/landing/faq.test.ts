import { FAQ_CATEGORIES, FAQ_ITEMS } from '@/lib/data/faq';
import { describe, expect, it } from 'vitest';

describe('FAQ dataset and structure', () => {
  it('contains all required categories', () => {
    const categoryIds = FAQ_CATEGORIES.map((c) => c.id);
    expect(categoryIds).toContain('all');
    expect(categoryIds).toContain('cuenta');
    expect(categoryIds).toContain('integraciones');
    expect(categoryIds).toContain('siku-ai');
    expect(categoryIds).toContain('planes');
    expect(categoryIds).toContain('facturacion');
    expect(categoryIds).toContain('train-link');
    expect(categoryIds).toContain('privacidad');
    expect(categoryIds).toContain('soporte');
  });

  it('has valid non-empty questions and answers for all items', () => {
    expect(FAQ_ITEMS.length).toBeGreaterThanOrEqual(16);

    for (const item of FAQ_ITEMS) {
      expect(item.id).toBeTruthy();
      expect(item.category).toBeTruthy();
      expect(item.question.length).toBeGreaterThanOrEqual(5);
      expect(item.answer.length).toBeGreaterThanOrEqual(10);
    }
  });

  it('covers endurance, ai, and integrations domains', () => {
    const questionsText = FAQ_ITEMS.map(
      (f) => `${f.question.toLowerCase()} ${f.answer.toLowerCase()}`,
    ).join(' ');
    expect(questionsText).toContain('garmin');
    expect(questionsText).toContain('siku');
    expect(questionsText).toContain('rgpd');
    expect(questionsText).toContain('train-link');
  });
});
