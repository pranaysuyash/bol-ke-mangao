function meaningfulUnsaved(state, hasDetails = false) {
  return Boolean(state?.pending || (!state?.saved && (state?.rows?.length || hasDetails)));
}

export function hasUnsavedWork(restock, customers) {
  return meaningfulUnsaved(restock) || customers.some(order =>
    meaningfulUnsaved(order.state, Boolean(order.name.trim() || order.note.trim())));
}

// Plain text is intentionally for manual recovery, never an order transmission.
export function formatDraftForRecovery({mode, state, name = '', note = '', heard = ''}) {
  const lines = [mode === 'customer' ? 'Customer draft' : 'Restocking draft for Sharma ji'];
  if (mode === 'customer') lines.push(`Customer: ${name || '(not named)'}`, `Note: ${note || '(none)'}`);
  if (state.rows.length) {
    for (const row of state.rows) lines.push(`${row.name} | ${row.pack} g | ${row.quantity} packets`);
  } else lines.push('(No items)');
  if (state.pending) {
    lines.push('Clarification pending; no change has been applied.');
    if (heard) lines.push(`Last heard: ${heard}`);
  }
  lines.push('Draft only. Nothing has been sent.');
  return lines.join('\n');
}
