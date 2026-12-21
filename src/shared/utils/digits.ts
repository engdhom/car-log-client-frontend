/** Converts Arabic-Indic (٠-٩) and Persian (۰-۹) digits to Western digits. Never use on passwords (D-32). */
export function toWesternDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));
}
