import { setSidebarFilter } from '../core/state';
import { renderSidebarNav } from './render';

// Deliberately lightweight: filters the sidebar list only, doesn't touch
// the main library grid or open the Ctrl+Space quick-launch overlay.
// Quick launch stays the fast, keyboard-driven way to jump straight to
// an app; this box is just for browsing/narrowing what's visible in the
// sidebar while you work.
const input = document.querySelector<HTMLInputElement>('#sidebar-filter')!;

input.addEventListener('input', () => {
  setSidebarFilter(input.value);
  renderSidebarNav();
});

// Esc clears the filter and gives focus back, rather than doing nothing —
// consistent with Esc's meaning elsewhere in the app (closes quick
// launch, dialogs, open menus).
input.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && input.value) {
    e.stopPropagation();
    input.value = '';
    setSidebarFilter('');
    renderSidebarNav();
  }
});
