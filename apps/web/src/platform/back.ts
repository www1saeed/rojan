/** Something that the back button of Android can close or leave. */
interface Closable {
  readonly open: boolean;
  dispatchEvent(event: Event): boolean;
  close(): void;
}

/**
 * What the back button does: it closes the dialog on top, as the Escape key would, then goes back
 * through the views, and finally leaves the app.
 */
export function goBack(
  dialogs: readonly Closable[],
  canGoBack: boolean,
  { back, leave }: { back: () => void; leave: () => void },
): void {
  const dialog = dialogs.findLast(({ open }) => open);
  if (dialog) {
    if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
  } else if (canGoBack) back();
  else leave();
}
