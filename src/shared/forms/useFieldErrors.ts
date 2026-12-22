import { useState } from 'react';

type Rules<Field extends PropertyKey> = Partial<Record<Field, string | null>>;

/**
 * When field errors appear and disappear (DESIGN_SYSTEM v1.6.3 §7.2):
 * 1. They appear on submit only (`submit()`).
 * 2. A shown error is re-checked on every change and goes the moment the value is valid.
 * 3. While still wrong it keeps its message; on blur (`handleBlur`) the message follows the current problem.
 * 4. Every shown error is re-checked against all values, so linked fields (password and its confirmation) clear together.
 * 5-6. `changedSinceSubmit(field)` lets the page hide a server error or banner about a field once that field changes.
 *
 * `check` returns a rule code per field (null when valid); the page turns codes into messages.
 */
export function useFieldErrors<Values extends object>(values: Values, check: (values: Values) => Rules<keyof Values>) {
  type Field = keyof Values;
  const [rules, setRules] = useState<Rules<Field>>({});
  const [changed, setChanged] = useState<ReadonlySet<Field>>(new Set());
  const [seenValues, setSeenValues] = useState(values);

  // Adjusting state while rendering (React's pattern for reacting to new props) avoids an extra effect pass.
  const changedNow = (Object.keys(values) as Field[]).filter((field) => !Object.is(values[field], seenValues[field]));
  if (changedNow.length > 0) {
    setSeenValues(values);
    setChanged((current) => new Set([...current, ...changedNow]));
    const current = check(values);
    setRules((shown) => keepWhere(shown, (field) => Boolean(current[field])));
  }

  /**
   * Checks every field and shows the errors. Returns true when there is at least one.
   * `shouldShow` leaves some out, e.g. the required fields a form may send empty (D-78).
   */
  function submit(shouldShow: (field: Field, rule: string) => boolean = () => true): boolean {
    const checked = check(values);
    const shown = keepWhere(checked, (field) => Boolean(checked[field]) && shouldShow(field, checked[field]!));
    setRules(shown);
    setChanged(new Set());
    return Object.keys(shown).length > 0;
  }

  /** For the form's onBlur (it bubbles): shown errors take the current problem; no new error appears. */
  function handleBlur() {
    const current = check(values);
    setRules((shown) => {
      const updated = keepWhere(shown, (field) => Boolean(current[field]));
      for (const field of Object.keys(updated) as Field[]) updated[field] = current[field];
      return updated;
    });
  }

  return {
    ruleOf: (field: Field) => rules[field] ?? null,
    changedSinceSubmit: (field: Field) => changed.has(field),
    submit,
    handleBlur,
  };
}

function keepWhere<Field extends PropertyKey>(rules: Rules<Field>, keep: (field: Field) => boolean): Rules<Field> {
  return Object.fromEntries(Object.entries(rules).filter(([field]) => keep(field as Field))) as Rules<Field>;
}
