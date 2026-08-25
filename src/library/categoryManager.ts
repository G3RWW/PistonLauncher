import { apps, categories, setCategories } from '../core/state';
import { saveCategories } from '../core/storage';
import { renameCategory, deleteCategory } from '../core/actions';

const modal = document.querySelector<HTMLDivElement>('#manage-categories-modal')!;
const list = document.querySelector<HTMLDivElement>('#manage-categories-list')!;

// "Uncategorized" isn't user-managed — same rule the category-heading
// ✎/✕ icons already follow in the main library.
function managedCategories(): string[] {
  return categories.filter((c) => c !== 'Uncategorized');
}

function moveCategory(name: string, direction: -1 | 1) {
  const from = categories.indexOf(name);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= categories.length) return;
  // Reordering must stay within the managed (non-"Uncategorized") slice —
  // swapping across that boundary would silently reorder relative to a
  // category the user can't see or control here.
  if (categories[to] === 'Uncategorized') return;

  const next = [...categories];
  [next[from], next[to]] = [next[to], next[from]];
  setCategories(next);
  saveCategories(next);
  refreshCategoryManagerList();
  // Order affects the main library's section order and the sidebar's
  // group order too — both need a full rebuild, same as
  // renameCategory/deleteCategory already trigger.
  import('./render').then(({ renderView }) => renderView());
}

export function refreshCategoryManagerList() {
  list.innerHTML = '';
  const names = managedCategories();

  if (names.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'manage-categories-empty';
    empty.textContent = 'No categories yet — add one below.';
    list.appendChild(empty);
    return;
  }

  names.forEach((name, i) => {
    const row = document.createElement('div');
    row.className = 'category-manager-row';

    const order = document.createElement('div');
    order.className = 'category-manager-order';

    const up = document.createElement('button');
    up.className = 'category-order-btn';
    up.disabled = i === 0;
    up.title = 'Move up';
    up.innerHTML = '<i data-lucide="chevron-up" class="icon"></i>';
    up.addEventListener('click', () => moveCategory(name, -1));

    const down = document.createElement('button');
    down.className = 'category-order-btn';
    down.disabled = i === names.length - 1;
    down.title = 'Move down';
    down.innerHTML = '<i data-lucide="chevron-down" class="icon"></i>';
    down.addEventListener('click', () => moveCategory(name, 1));

    order.append(up, down);

    const label = document.createElement('span');
    label.className = 'category-manager-name';
    label.textContent = name;

    const count = document.createElement('span');
    count.className = 'category-manager-count';
    const n = apps.filter((a) => a.category === name).length;
    count.textContent = `${n}`;

    const actions = document.createElement('div');
    actions.className = 'category-manager-actions';

    const rename = document.createElement('button');
    rename.className = 'category-manager-icon-btn';
    rename.title = 'Rename';
    rename.innerHTML = '<i data-lucide="pencil" class="icon"></i>';
    rename.addEventListener('click', async () => {
      await renameCategory(name);
      refreshCategoryManagerList();
    });

    const del = document.createElement('button');
    del.className = 'category-manager-icon-btn danger';
    del.title = 'Delete';
    del.innerHTML = '<i data-lucide="trash-2" class="icon"></i>';
    del.addEventListener('click', async () => {
      await deleteCategory(name);
      refreshCategoryManagerList();
    });

    actions.append(rename, del);
    row.append(order, label, count, actions);
    list.appendChild(row);
  });

  (window as any).lucide?.createIcons();
}

document.querySelector<HTMLButtonElement>('#open-manage-categories-btn')!.addEventListener('click', () => {
  refreshCategoryManagerList();
  modal.classList.remove('hidden');
});
document.querySelector<HTMLButtonElement>('#manage-categories-close-btn')!.addEventListener('click', () => {
  modal.classList.add('hidden');
});
