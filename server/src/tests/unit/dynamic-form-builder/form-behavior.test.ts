import { formCssRejection, formScopeClass, scopeFormCss } from '@application/dynamic-form-builder/form-behavior';

describe('form behavior contract', () => {
  it('scopes selectors to the form and leaves at-rules that are not style blocks intact', () => {
    const scoped = scopeFormCss(
      'input, textarea { color: navy; } @media (max-width: 600px) { body { margin: 0; } } @keyframes spin { from { opacity: 0; } }',
      formScopeClass('contact-form'),
    );

    expect(scoped).toContain('.df-form-contact-form input');
    expect(scoped).toContain('.df-form-contact-form textarea');
    expect(scoped).toContain('@media (max-width: 600px){.df-form-contact-form');
    expect(scoped).not.toContain('.df-form-contact-form from');
  });

  it('drops CSS that can leave the form stylesheet', () => {
    expect(formCssRejection('@import "https://evil.example/a.css";')).toMatch(/imports/);
    expect(scopeFormCss('@import "https://evil.example/a.css";', 'df-form-x')).toBe('');
  });
});
