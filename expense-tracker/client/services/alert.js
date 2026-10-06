// All SweetAlert2 (swal) pop-ups live in ONE file, so the whole app talks to the user in a consistent way.
//
//   notify.success('Saved')        -> small toast in the corner (auto-hides)  - for "it worked" messages
//   showError(title, text)         -> modal pop-up                            - for errors the user must read
//   confirmDelete(tx)              -> modal with Yes / No                     - before anything destructive
//
import Swal from 'sweetalert2';

// Shared look (colours come from CSS variables, so pop-ups follow light/dark mode automatically)
const modal = Swal.mixin({
  buttonsStyling: false,
  reverseButtons: true,
  customClass: {
    popup: 'swal-ledger',
    confirmButton: 'swal-btn swal-btn-confirm',
    cancelButton: 'swal-btn swal-btn-cancel',
  },
});

const toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3200,
  timerProgressBar: true,
  customClass: { popup: 'swal-ledger swal-toast' },
  didOpen: (el) => {
    // pause the timer while the mouse is over the toast so people can finish reading
    el.addEventListener('mouseenter', Swal.stopTimer);
    el.addEventListener('mouseleave', Swal.resumeTimer);
  },
});

// Swal's "html" option renders real HTML, so anything typed by a user MUST be escaped first
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const notify = {
  success: (title) => toast.fire({ icon: 'success', title }),
  error: (title) => toast.fire({ icon: 'error', title, timer: 5000 }),
  info: (title) => toast.fire({ icon: 'info', title }),
  warning: (title) => toast.fire({ icon: 'warning', title, timer: 5000 }),
};

export const showError = (title, text) =>
  modal.fire({ icon: 'error', title, text, confirmButtonText: 'OK' });

export const confirmDelete = async (tx, amountText) => {
  const result = await modal.fire({
    icon: 'warning',
    title: 'Delete this transaction?',
    html: `<b>${escapeHtml(tx.title)}</b> (${escapeHtml(amountText)}) will be removed permanently.`,
    showCancelButton: true,
    confirmButtonText: 'Yes, delete it',
    cancelButtonText: 'Keep it',
    focusCancel: true, // pressing Enter by accident will NOT delete
    customClass: { popup: 'swal-ledger', confirmButton: 'swal-btn swal-btn-danger', cancelButton: 'swal-btn swal-btn-cancel' },
  });
  return result.isConfirmed;
};

export const confirmLogout = async () => {
  const result = await modal.fire({
    icon: 'question',
    title: 'Sign out?',
    text: 'You will need to sign in again to see your data.',
    showCancelButton: true,
    confirmButtonText: 'Sign out',
    cancelButtonText: 'Stay',
  });
  return result.isConfirmed;
};

export const sessionExpired = () =>
  modal.fire({
    icon: 'info',
    title: 'Session expired',
    text: 'For your security you were signed out. Please sign in again.',
    confirmButtonText: 'Sign in',
    allowOutsideClick: false,
  });

export const budgetExceeded = (spentText, budgetText, overText) =>
  modal.fire({
    icon: 'warning',
    title: 'Monthly budget exceeded',
    html: `You have spent <b>${escapeHtml(spentText)}</b> this month, against a budget of <b>${escapeHtml(budgetText)}</b>.<br/>That is <b>${escapeHtml(overText)}</b> over budget.`,
    confirmButtonText: 'Got it',
  });
