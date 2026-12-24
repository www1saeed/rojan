import { describe, expect, it, vi } from 'vitest';
import { goBack } from './back';

const dialog = (open: boolean, accepts = true) => ({
  open,
  dispatchEvent: vi.fn(() => accepts),
  close: vi.fn(),
});
const actions = () => ({ back: vi.fn(), leave: vi.fn() });

describe('back button', () => {
  it('closes the open dialog before anything else', () => {
    const [closed, open, to] = [dialog(false), dialog(true), actions()];
    goBack([open, closed], true, to);
    expect(open.close).toHaveBeenCalledOnce();
    expect(closed.close).not.toHaveBeenCalled();
    expect(to.back).not.toHaveBeenCalled();
  });

  it('leaves it to the dialog whether it closes', () => {
    const [open, to] = [dialog(true, false), actions()];
    goBack([open], false, to);
    expect(open.dispatchEvent).toHaveBeenCalledOnce();
    expect(open.close).not.toHaveBeenCalled();
    expect(to.leave).not.toHaveBeenCalled();
  });

  it('goes back through the views and then leaves the app', () => {
    const to = actions();
    goBack([dialog(false)], true, to);
    expect(to.back).toHaveBeenCalledOnce();
    expect(to.leave).not.toHaveBeenCalled();
    goBack([], false, to);
    expect(to.leave).toHaveBeenCalledOnce();
  });
});
