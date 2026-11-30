import { safeRedirect } from '@/lib/redirect';

describe('safeRedirect', () => {
  it('menerima path internal', () => {
    expect(safeRedirect('/my-tickets?tab=2', '/')).toBe('/my-tickets?tab=2');
  });

  it.each([null, '', 'https://jahat.example', '//jahat.example', '/\\jahat.example', 'javascript:alert(1)'])('menolak %p', (value) => {
    expect(safeRedirect(value, '/admin')).toBe('/admin');
  });
});
