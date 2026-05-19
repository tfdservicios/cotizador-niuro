/* Tests para api/_lib/llm.js.
 * Cubre getVoiceRules() con cache + invalidateVoiceCache + fallback al
 * NIURO_VOICE hardcoded cuando KV está vacío.
 * NO testea callLLM/getClient porque requiere GROQ_API_KEY real (skip).
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { NIURO_VOICE, getVoiceRules, invalidateVoiceCache } from '../api/_lib/llm.js';
import { saveSetting } from '../api/_lib/kv.js';

describe('NIURO_VOICE constant', () => {
  it('contiene la voz Niuro core', () => {
    expect(NIURO_VOICE).toContain('Voz Niuro');
    expect(NIURO_VOICE).toContain('Primera persona plural');
  });

  it('lista palabras prohibidas críticas', () => {
    expect(NIURO_VOICE).toContain('potenciar');
    expect(NIURO_VOICE).toContain('robusto');
    expect(NIURO_VOICE).toContain('sinergias');
  });
});

describe('getVoiceRules()', () => {
  beforeEach(() => {
    invalidateVoiceCache();
  });

  it('devuelve NIURO_VOICE cuando KV no tiene settings:voice configurado', async () => {
    // Aseguramos que voice no esté en KV
    await saveSetting('voice', null);
    invalidateVoiceCache();
    const rules = await getVoiceRules();
    expect(rules).toBe(NIURO_VOICE);
  });

  it('compone voice desde KV cuando settings:voice tiene datos', async () => {
    await saveSetting('voice', {
      voiceLine: 'Tono founder-a-founder',
      banned: 'potenciar, sinergias',
      rules: '• Tuteo siempre.\n• Máximo 35 palabras por card.',
    });
    invalidateVoiceCache();
    const rules = await getVoiceRules();
    expect(rules).toContain('Tono founder-a-founder');
    expect(rules).toContain('potenciar, sinergias');
    expect(rules).toContain('Tuteo siempre');
  });

  it('usa cache en la segunda llamada (mismo valor sin re-fetchar KV)', async () => {
    await saveSetting('voice', { voiceLine: 'V1' });
    invalidateVoiceCache();
    const first = await getVoiceRules();
    // Cambiar el value en KV pero NO invalidar cache → debería devolver el cached
    await saveSetting('voice', { voiceLine: 'V2-NEW' });
    const second = await getVoiceRules();
    expect(second).toBe(first);
    expect(second).toContain('V1');
    expect(second).not.toContain('V2-NEW');
  });

  it('invalidateVoiceCache() fuerza re-fetch', async () => {
    await saveSetting('voice', { voiceLine: 'A' });
    invalidateVoiceCache();
    const first = await getVoiceRules();
    expect(first).toContain('A');

    await saveSetting('voice', { voiceLine: 'B-NEW' });
    invalidateVoiceCache();
    const second = await getVoiceRules();
    expect(second).toContain('B-NEW');
    expect(second).not.toBe(first);
  });

  it('fallback a NIURO_VOICE si el valor en KV es shape inválido', async () => {
    await saveSetting('voice', 'not-an-object');
    invalidateVoiceCache();
    const rules = await getVoiceRules();
    expect(rules).toBe(NIURO_VOICE);
  });

  it('compone parcial cuando solo voiceLine está', async () => {
    await saveSetting('voice', { voiceLine: 'Solo tono', banned: '', rules: '' });
    invalidateVoiceCache();
    const rules = await getVoiceRules();
    expect(rules).toContain('Solo tono');
    expect(rules).toContain('Voz Niuro');
  });
});
