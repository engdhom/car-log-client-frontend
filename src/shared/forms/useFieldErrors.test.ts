// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useFieldErrors } from './useFieldErrors';

interface Values {
  name: string;
  password: string;
  confirmPassword: string;
}

const EMPTY: Values = { name: '', password: '', confirmPassword: '' };

function check(values: Values) {
  return {
    name: values.name.trim() ? null : 'NameRequired',
    password: !values.password ? 'PasswordRequired' : values.password.length < 8 ? 'PasswordTooShort' : null,
    confirmPassword: values.confirmPassword !== values.password ? 'PasswordsDoNotMatch' : null,
  };
}

function renderForm(initial: Values = EMPTY) {
  return renderHook(({ values }) => useFieldErrors(values, check), { initialProps: { values: initial } });
}

describe('useFieldErrors (DESIGN_SYSTEM 7.2)', () => {
  it('shows nothing before the first submit, even for wrong values', () => {
    const { result, rerender } = renderForm();
    rerender({ values: { ...EMPTY, password: 'abc' } });

    expect(result.current.ruleOf('name')).toBeNull();
    expect(result.current.ruleOf('password')).toBeNull();
  });

  it('shows every error on submit and reports that there is one', () => {
    const { result } = renderForm();
    let hasErrors = false;
    act(() => { hasErrors = result.current.submit(); });

    expect(hasErrors).toBe(true);
    expect(result.current.ruleOf('name')).toBe('NameRequired');
    expect(result.current.ruleOf('password')).toBe('PasswordRequired');
  });

  it('reports no errors when every value is valid', () => {
    const { result } = renderForm({ name: 'علي', password: 'Qa-Pass-2026', confirmPassword: 'Qa-Pass-2026' });
    let hasErrors = true;
    act(() => { hasErrors = result.current.submit(); });

    expect(hasErrors).toBe(false);
    expect(result.current.ruleOf('name')).toBeNull();
  });

  it('removes an error the moment the value becomes valid', () => {
    const { result, rerender } = renderForm();
    act(() => { result.current.submit(); });
    rerender({ values: { ...EMPTY, name: 'ع' } });

    expect(result.current.ruleOf('name')).toBeNull();
    expect(result.current.ruleOf('password')).toBe('PasswordRequired');
  });

  it('keeps the old message while typing, and takes the current problem on blur', () => {
    const { result, rerender } = renderForm();
    act(() => { result.current.submit(); });
    rerender({ values: { ...EMPTY, password: 'abc' } });

    expect(result.current.ruleOf('password')).toBe('PasswordRequired');

    act(() => { result.current.handleBlur(); });
    expect(result.current.ruleOf('password')).toBe('PasswordTooShort');
  });

  it('never shows a new error on blur', () => {
    const { result, rerender } = renderForm({ ...EMPTY, name: 'علي' });
    act(() => { result.current.submit(); });
    rerender({ values: { ...EMPTY, name: '' } });
    act(() => { result.current.handleBlur(); });

    expect(result.current.ruleOf('name')).toBeNull();
  });

  it('clears linked fields together: fixing the password also clears the confirmation', () => {
    const { result, rerender } = renderForm({ name: 'علي', password: 'Qa-Pass-2026', confirmPassword: 'Qa-Pass-2025' });
    act(() => { result.current.submit(); });
    expect(result.current.ruleOf('confirmPassword')).toBe('PasswordsDoNotMatch');

    rerender({ values: { name: 'علي', password: 'Qa-Pass-2025', confirmPassword: 'Qa-Pass-2025' } });
    expect(result.current.ruleOf('confirmPassword')).toBeNull();
  });

  it('tracks which fields changed since the last submit', () => {
    const { result, rerender } = renderForm();
    act(() => { result.current.submit(); });
    expect(result.current.changedSinceSubmit('name')).toBe(false);

    rerender({ values: { ...EMPTY, name: 'ع' } });
    expect(result.current.changedSinceSubmit('name')).toBe(true);
    expect(result.current.changedSinceSubmit('password')).toBe(false);

    act(() => { result.current.submit(); });
    expect(result.current.changedSinceSubmit('name')).toBe(false);
  });

  it('submit(shouldShow) leaves out the rules it is told to skip, and reports only what it shows (D-78)', () => {
    const { result } = renderForm({ ...EMPTY, password: 'abc' });
    let hasErrors = false;
    act(() => { hasErrors = result.current.submit((field, rule) => !(field === 'name' && rule === 'NameRequired')); });

    expect(hasErrors).toBe(true);
    expect(result.current.ruleOf('name')).toBeNull();
    expect(result.current.ruleOf('password')).toBe('PasswordTooShort');
  });

  it('submit(shouldShow) reports no errors when every failing rule is skipped (D-78)', () => {
    const { result } = renderForm();
    let hasErrors = true;
    act(() => { hasErrors = result.current.submit((_field, rule) => !rule.endsWith('Required')); });

    expect(hasErrors).toBe(false);
    expect(result.current.ruleOf('name')).toBeNull();
    expect(result.current.ruleOf('password')).toBeNull();
  });

  it('a plain submit after a filtered one shows every error again', () => {
    const { result } = renderForm();
    act(() => { result.current.submit(() => false); });
    act(() => { result.current.submit(); });

    expect(result.current.ruleOf('name')).toBe('NameRequired');
    expect(result.current.ruleOf('password')).toBe('PasswordRequired');
  });
});
