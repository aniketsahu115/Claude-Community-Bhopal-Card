// Social platforms for the handle on the badge. `at` = handles start with "@".
// The empty key prints the handle without a platform name.
export const PLATFORMS = [
  { key: '', name: 'No label' },
  { key: 'linkedin', name: 'LinkedIn', at: false },
  { key: 'x', name: 'X', at: true },
  { key: 'instagram', name: 'Instagram', at: true },
  { key: 'github', name: 'GitHub', at: false },
];

// Returns { platform, handle } as printed on the badge; handle is '' if there is none.
export function formatHandle(key, raw) {
  const str = (raw || '').trim();
  const p = PLATFORMS.find((x) => x.key === key);
  if (!p || !p.key) {
    return { platform: '', handle: !str || str.startsWith('@') || str.includes('.') ? str : '@' + str };
  }
  // Accept a pasted profile link: keep only the last part of its path.
  const last = str.replace(/[?#].*$/, '').split('/').filter(Boolean).pop() || '';
  const user = last.replace(/^@+/, '');
  return { platform: p.name, handle: user && p.at ? '@' + user : user };
}
