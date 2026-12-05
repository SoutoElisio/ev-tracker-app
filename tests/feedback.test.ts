import { describe, expect, it } from 'vitest';
import { feedbackUrl } from '../src/ui/feedback';

describe('feedbackUrl', () => {
  it("pre-fills the owner's form with the game and the build, URL-encoded", () => {
    const url = new URL(feedbackUrl('Scarlet / Violet', '0.9.0 (2026-12-05 01:46 UTC)'));
    expect(url.origin + url.pathname).toBe('https://docs.google.com/forms/d/e/1FAIpQLScTcycSMqKmSg5qHyOcF66dSyJ2k8DfjCHGeqOe3dAyKf5hfw/viewform');
    expect(url.searchParams.get('usp')).toBe('pp_url');
    expect(url.searchParams.get('entry.460764683')).toBe('Scarlet / Violet');
    expect(url.searchParams.get('entry.2130803649')).toBe('0.9.0 (2026-12-05 01:46 UTC)');
  });

  it('encodes characters that would break the link', () => {
    expect(feedbackUrl('A & B', '1#2')).toContain('entry.460764683=A+%26+B');
    expect(feedbackUrl('A & B', '1#2')).toContain('entry.2130803649=1%232');
  });
});
