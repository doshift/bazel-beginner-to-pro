import { describe, expect, it } from 'vitest';
import { GLOSSARY_TERMS } from '#lib/data/glossary';
import { tokenizeGlossary } from './glossaryMatch';

describe('glossary data & matcher', () => {
  it('has unique non-empty glossary entries with ELI4 explanations', () => {
    const ids = GLOSSARY_TERMS.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of GLOSSARY_TERMS) {
      expect(entry.term.length).toBeGreaterThan(2);
      expect(entry.eli4.length).toBeGreaterThan(20);
      expect(entry.inBazel.length).toBeGreaterThan(10);
      expect(entry.aliases.length).toBeGreaterThan(0);
    }
  });

  it('round-trips arbitrary prose without losing or altering any character', () => {
    const sample =
      'Build hermetic non-hermetic Skyframe BwoB with cfg="exec", $(execpath), $(rootpath), select(), --disk_cache, ISO 26262, SOME/IP, and CAN-FD!';
    const segments = tokenizeGlossary(sample, { maxPerTerm: 2 });
    expect(segments.map((s) => s.text).join('')).toBe(sample);
  });

  it('matches key Bazel & embedded jargon accurately', () => {
    const sample =
      'Use hermeticity, Skyframe Early-Cutoff, cfg="exec", $(execpath), ISO 26262, SOME/IP, CAN-FD, and --disk_cache for BwoB.';
    const termIds = tokenizeGlossary(sample)
      .filter((s) => s.kind === 'term')
      .map((s) => s.termId);

    expect(termIds).toEqual(
      expect.arrayContaining([
        'hermetic',
        'skyframe',
        'early-cutoff',
        'cfg-exec',
        'execpath',
        'iso-26262',
        'some-ip',
        'can-fd',
        'disk-cache',
        'bwob'
      ])
    );
  });

  it('does NOT false-match case-sensitive acronyms inside regular lowercase prose', () => {
    const prose = 'scrolling silicon while ecu.elf cases sit neatly with self and belts';
    const matched = tokenizeGlossary(prose).filter((s) => s.kind === 'term');
    expect(matched).toEqual([]);
  });

  it('highlights only the first occurrence per term by default (maxPerTerm = 1)', () => {
    const text = 'hermetic builds stay hermetic inside a sandbox and another sandbox';
    const terms = tokenizeGlossary(text).filter((s) => s.kind === 'term');
    expect(terms.map((t) => t.termId)).toEqual(['hermetic', 'sandbox']);
  });
});
