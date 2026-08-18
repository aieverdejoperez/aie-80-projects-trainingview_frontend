import { describe, expect, it } from 'vitest';
import { CreateFaqInputSchema, FaqItemSchema, UpdateFaqInputSchema } from './faqs.contract';

describe('faqs.contract', () => {
  it('parses valid FAQ item correctly', () => {
    const raw = {
      id: '11111111-1111-1111-1111-111111111101',
      category: 'cuenta',
      question: '¿Cómo creo una cuenta en TrainingView?',
      answer: 'Puedes registrarte en trainingview.es...',
      locale: 'es',
      sortOrder: 1,
      isActive: true,
      views: 120,
      helpfulVotes: 15,
      notHelpfulVotes: 1,
      createdAt: '2026-08-01T10:00:00Z',
      updatedAt: '2026-08-01T10:00:00Z',
    };

    const parsed = FaqItemSchema.parse(raw);
    expect(parsed.id).toBe(raw.id);
    expect(parsed.category).toBe('cuenta');
    expect(parsed.question).toBe(raw.question);
    expect(parsed.isActive).toBe(true);
    expect(parsed.views).toBe(120);
  });

  it('applies defaults on missing optional fields', () => {
    const raw = {
      id: '11111111-1111-1111-1111-111111111101',
      category: 'siku-ai',
      question: '¿Qué es SIKU AI?',
      answer: 'Es el asistente de IA...',
      createdAt: '2026-08-01T10:00:00Z',
      updatedAt: '2026-08-01T10:00:00Z',
    };

    const parsed = FaqItemSchema.parse(raw);
    expect(parsed.locale).toBe('es');
    expect(parsed.sortOrder).toBe(0);
    expect(parsed.isActive).toBe(true);
    expect(parsed.views).toBe(0);
    expect(parsed.helpfulVotes).toBe(0);
    expect(parsed.notHelpfulVotes).toBe(0);
  });

  it('validates CreateFaqInputSchema', () => {
    expect(() =>
      CreateFaqInputSchema.parse({
        category: '',
        question: '¿Pregunta?',
        answer: 'Respuesta válida',
      }),
    ).toThrow();

    expect(() =>
      CreateFaqInputSchema.parse({
        category: 'cuenta',
        question: 'No',
        answer: 'Respuesta válida',
      }),
    ).toThrow();

    const valid = CreateFaqInputSchema.parse({
      category: 'cuenta',
      question: '¿Cómo funciona?',
      answer: 'Esta es una respuesta detallada.',
    });
    expect(valid.category).toBe('cuenta');
    expect(valid.locale).toBe('es');
    expect(valid.isActive).toBe(true);
  });

  it('validates UpdateFaqInputSchema', () => {
    const valid = UpdateFaqInputSchema.parse({
      category: 'integraciones',
      question: '¿Cómo conectar Garmin?',
      answer: 'Desde Ajustes → Dispositivos puedes conectar Garmin Connect.',
      sortOrder: 2,
      isActive: false,
    });
    expect(valid.category).toBe('integraciones');
    expect(valid.isActive).toBe(false);
  });
});
