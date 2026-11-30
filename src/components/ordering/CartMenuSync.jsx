import { useEffect, useRef } from 'react';
import { useCart } from '../../context/CartContext.jsx';
import { useMenu } from '../../context/MenuContext.jsx';
import { menuFingerprint, resolveCartLinePricing } from '../../data/menu.js';

/**
 * Drops unavailable cart lines and refreshes unit prices from the live menu.
 */
export default function CartMenuSync() {
  const { menuGroups, loading, error, itemCount } = useMenu();
  const { items, syncLines } = useCart();
  const lastKey = useRef('');

  useEffect(() => {
    if (loading || error || !itemCount) return;
    const key = menuFingerprint(menuGroups);
    if (!key || key === lastKey.current) return;

    const next = [];
    let changed = false;
    for (const line of items) {
      const pricing = resolveCartLinePricing(line, menuGroups);
      if (!pricing) {
        changed = true;
        continue;
      }
      const patched = {
        ...line,
        unitPrice: pricing.unitPrice,
        basePrice: pricing.basePrice,
        menuItemId: pricing.menuItemId || line.menuItemId || null,
        posName: pricing.posName || line.posName || null,
        nameHi: pricing.nameHi || line.nameHi || null,
      };
      if (
        patched.unitPrice !== line.unitPrice ||
        patched.basePrice !== line.basePrice ||
        patched.menuItemId !== line.menuItemId ||
        patched.posName !== line.posName ||
        patched.nameHi !== line.nameHi
      ) {
        changed = true;
      }
      next.push(patched);
    }

    // Only mark fingerprint applied after a successful sync pass.
    lastKey.current = key;
    if (changed || next.length !== items.length) syncLines(next);
  }, [loading, error, itemCount, menuGroups, items, syncLines]);

  return null;
}
