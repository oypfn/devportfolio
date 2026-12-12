const FIELDS = [
  ['email', 'Contact email', value => {
    if (!value) return 'Enter a contact email.';
    return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value) ? '' : 'Use a format like name@example.com.';
  }],
  ['reference', 'Order reference', value => {
    if (!value) return 'Enter the order reference.';
    return /^ORD-[0-9]{4}$/.test(value) ? '' : 'Use ORD- followed by four digits.';
  }],
  ['reason', 'Reason', value => value ? '' : 'Choose a reason for the return.'],
];

export function validate(data) {
  return FIELDS.flatMap(([id, label, check]) => {
    const raw = data?.[id];
    const value = typeof raw === 'string' ? raw.trim() : '';
    const message = id === 'reason' && value && !['size', 'condition', 'other'].includes(value)
      ? 'Choose one of the listed reasons.' : check(value);
    return message ? [{ id, label, message }] : [];
  });
}
