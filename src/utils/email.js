const GMAIL_DOMAINS = new Set(['gmail.com', 'googlemail.com']);

function normalizeEmailAddress(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase();
}

function isValidEmail(value) {
  const email = normalizeEmailAddress(value);
  if (email.length < 6 || email.length > 191) return false;
  // Accept real Gmail (including dots and +tags) and other RFC-like addresses.
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
    email
  );
}

function isGmailAddress(value) {
  const email = normalizeEmailAddress(value);
  const at = email.lastIndexOf('@');
  if (at < 0) return false;
  return GMAIL_DOMAINS.has(email.slice(at + 1));
}

module.exports = { normalizeEmailAddress, isValidEmail, isGmailAddress, GMAIL_DOMAINS };
