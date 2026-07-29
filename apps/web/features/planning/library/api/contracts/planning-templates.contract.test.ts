import { describe, expect, it } from 'vitest';
import { PlanningTemplateListSchema, TemplatePlanSchema } from './planning-templates.contract';

const sample = {
  id: 'template-1',
  name: 'Base',
  sport: 'triathlon',
  durationDays: 14,
  createdAtUtc: '2026-07-27T00:00:00Z',
  updatedAtUtc: '2026-07-27T00:00:00Z',
  plan: {
    name: 'Base',
    sport: 'triathlon',
    periodizationModel: '3:1',
    durationDays: 14,
    macros: [],
  },
};

describe('TV-778 planning templates contract', () => {
  it('accepts a relative template and keeps dates out of the plan snapshot', () => {
    const parsed = PlanningTemplateListSchema.parse({ items: [sample] });
    expect(parsed.items[0]?.plan.durationDays).toBe(14);
    expect(parsed.items[0]?.plan).not.toHaveProperty('startDate');
    expect(parsed.items[0]?.plan).not.toHaveProperty('endDate');
  });

  it('rejects an absolute date accidentally added to the template plan', () => {
    expect(() => TemplatePlanSchema.parse({ ...sample.plan, startDate: '2026-07-27' })).toThrow();
  });
});
