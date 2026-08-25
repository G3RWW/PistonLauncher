import { loadBackupReminderDays, saveBackupReminderDays, loadLastBackupAt } from '../core/storage';
import { customAlert } from '../core/dialogs';

const modal = document.querySelector<HTMLDivElement>('#manage-backups-modal')!;
const label = document.querySelector<HTMLElement>('#last-backup-label')!;
const reminderToggle = document.querySelector<HTMLInputElement>('#backup-reminder-toggle')!;
const reminderDays = document.querySelector<HTMLInputElement>('#backup-reminder-days')!;

function formatLastBackup(timestamp: number | null): string {
  if (!timestamp) return 'Never';
  const days = Math.floor((Date.now() - timestamp) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

export function refreshLastBackupLabel() {
  label.textContent = formatLastBackup(loadLastBackupAt());
}

function syncReminderInputs() {
  const days = loadBackupReminderDays();
  reminderToggle.checked = days !== null;
  reminderDays.value = String(days ?? 7);
  reminderDays.disabled = days === null;
}

document.querySelector<HTMLButtonElement>('#open-manage-backups-btn')!.addEventListener('click', () => {
  refreshLastBackupLabel();
  syncReminderInputs();
  modal.classList.remove('hidden');
});
document.querySelector<HTMLButtonElement>('#manage-backups-close-btn')!.addEventListener('click', () => {
  modal.classList.add('hidden');
});

reminderToggle.addEventListener('change', () => {
  reminderDays.disabled = !reminderToggle.checked;
  saveBackupReminderDays(reminderToggle.checked ? Number(reminderDays.value) || 7 : null);
});
reminderDays.addEventListener('change', () => {
  if (reminderToggle.checked) saveBackupReminderDays(Number(reminderDays.value) || 7);
});

// Startup check: if a reminder interval is set and enough days have
// passed since the last backup (or none was ever taken), nudge once.
// This only ever points the user at the existing manual export — there's
// no scheduled/automatic backup to configure yet.
function checkReminderOnStartup() {
  const days = loadBackupReminderDays();
  if (days === null) return;
  const last = loadLastBackupAt();
  const overdue = last === null || Date.now() - last > days * 86_400_000;
  if (overdue) {
    customAlert(
      'Backup reminder',
      last === null
        ? "You haven't backed up your library yet. Use Manage → Manage backups to create one."
        : `It's been over ${days} day(s) since your last backup. Use Manage → Manage backups to create one.`
    );
  }
}
checkReminderOnStartup();
