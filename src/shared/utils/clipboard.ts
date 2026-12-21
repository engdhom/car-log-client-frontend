/**
 * Copies text. The Clipboard API can be refused (no permission, a page not served over https), so fall back to
 * the older copy command on a hidden field. Returns false when neither worked.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    // Inside an open modal dialog the rest of the page is inert, so the field goes where the focus is.
    (document.activeElement?.closest('dialog') ?? document.body).append(field);
    const previousFocus = document.activeElement as HTMLElement | null;
    field.select();
    const isCopied = document.execCommand('copy');
    field.remove();
    previousFocus?.focus();
    return isCopied;
  }
}
