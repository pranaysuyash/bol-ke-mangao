// All current app tabs coordinate both draft collections through one lock.
// Nonparticipating old tabs and browsers without Web Locks remain uncoordinated.
export async function withDraftLock(locks, write) {
  if (!locks?.request) return {value: await write(), coordinated:false};
  const value = await locks.request('bol-ke-mangao-draft-storage', write);
  return {value, coordinated:true};
}
