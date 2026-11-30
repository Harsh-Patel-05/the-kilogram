const ADDR_KEY = 'kg-last-address';

export function loadSavedAddress() {
  try {
    const raw = localStorage.getItem(ADDR_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAddress(address) {
  try {
    if (!address) {
      localStorage.removeItem(ADDR_KEY);
      return;
    }
    localStorage.setItem(ADDR_KEY, JSON.stringify(address));
  } catch {
    /* private mode */
  }
}

export { ADDR_KEY };
