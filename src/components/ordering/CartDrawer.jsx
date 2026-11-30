import { useEffect, useMemo, useRef, useState } from 'react';
import { Bike, ChevronDown, Minus, Plus, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { formatPrice } from '../../data/menu.js';
import { restaurantLocation } from '../../data/restaurantLocation.js';
import { freeDeliveryProgress, resolveDeliveryCharge } from '../../lib/deliveryFees.js';
import { checkDeliveryEligibility } from '../../lib/haversine.js';
import { loadSavedAddress } from '../../lib/savedAddress.js';
import { lockBody, unlockBody } from '../../lib/bodyLock.js';
import useFocusTrap from '../../hooks/useFocusTrap.js';
import useOnlineOrdering from '../../hooks/useOnlineOrdering.js';
import './CartDrawer.css';

export default function CartDrawer({ open, onClose, onCheckout, menuReady = true }) {
  const { items, itemCount, subtotal, setQty, removeItem } = useCart();
  const panelRef = useRef(null);
  const onlineOrdering = useOnlineOrdering();
  const kitchenOpen = onlineOrdering.enabled;
  const wasUnlocked = useRef(false);
  const [billOpen, setBillOpen] = useState(true);
  const [savedAddress, setSavedAddress] = useState(() => loadSavedAddress());
  useFocusTrap(panelRef, open);

  const freeProg = useMemo(() => freeDeliveryProgress(subtotal), [subtotal]);
  const justUnlocked = freeProg.unlocked && !wasUnlocked.current;

  useEffect(() => {
    if (freeProg.unlocked) wasUnlocked.current = true;
    else wasUnlocked.current = false;
  }, [freeProg.unlocked]);

  useEffect(() => {
    if (!open) return undefined;
    setSavedAddress(loadSavedAddress());
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    lockBody();
    window.addEventListener('keydown', onKey);
    return () => {
      unlockBody();
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const distanceKm = useMemo(() => {
    if (savedAddress?.latitude == null || savedAddress?.longitude == null) return null;
    return checkDeliveryEligibility(
      savedAddress.latitude,
      savedAddress.longitude,
      restaurantLocation,
      restaurantLocation.deliveryRadiusKm,
    ).distanceKm;
  }, [savedAddress?.latitude, savedAddress?.longitude]);

  const feePreview = useMemo(
    () =>
      resolveDeliveryCharge({
        orderType: 'delivery',
        subtotal,
        distanceKm,
      }),
    [subtotal, distanceKm],
  );

  const deliveryKnown = distanceKm != null && Number.isFinite(distanceKm);
  const outOfArea = deliveryKnown && distanceKm > (restaurantLocation.deliveryRadiusKm || 2);
  const deliveryCharge = outOfArea ? 0 : feePreview.fee;
  const grandTotal = Math.max(0, subtotal + (deliveryKnown && !outOfArea ? deliveryCharge : 0));

  const freeDelivery = deliveryKnown && !outOfArea && feePreview.free;

  if (!open) return null;

  const canCheckout = menuReady && kitchenOpen;
  const freeMin = restaurantLocation.freeDeliveryMinSubtotal;
  const freeMaxKm = restaurantLocation.freeDeliveryMaxKm;
  const maxKm = restaurantLocation.deliveryRadiusKm;

  const closedNote = !menuReady
    ? 'Live menu unavailable — checkout is paused. Please refresh.'
    : !kitchenOpen
      ? onlineOrdering.detail
      : deliveryKnown
        ? outOfArea
          ? 'Your saved pin is outside our delivery area — change it at checkout or choose pickup.'
          : feePreview.reason || `Delivery to your saved pin · ${distanceKm.toFixed(2)} km`
        : 'Delivery fee is calculated from your pin at checkout.';

  return (
    <div className="kg-cart" role="dialog" aria-modal="true" aria-label="Your cart">
      <button type="button" className="kg-cart__backdrop" aria-label="Close cart" onClick={onClose} />
      <div className="kg-cart__panel" ref={panelRef} tabIndex={-1}>
        <header className="kg-cart__head">
          <div>
            <p className="eyebrow">Your order</p>
            <h2>
              <ShoppingBag aria-hidden="true" /> Cart
              {itemCount > 0 && <span className="kg-cart__count">{itemCount}</span>}
            </h2>
          </div>
          <button type="button" className="kg-cart__close" aria-label="Close" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="kg-cart__empty">
            <div className="kg-cart__empty-icon" aria-hidden="true">
              <ShoppingBag />
            </div>
            <p className="kg-cart__empty-title">Your cart is empty</p>
            <p>Browse the menu and tap a price to add dishes.</p>
            <a className="btn btn--red" href="#menu" onClick={onClose}>
              Browse menu
            </a>
          </div>
        ) : (
          <>
            <div
              className={`kg-cart__banner${freeProg.unlocked ? ' kg-cart__banner--free' : ''}${justUnlocked ? ' is-unlock' : ''}`}
              role="status"
            >
              {freeProg.unlocked ? (
                <>
                  <Sparkles aria-hidden="true" />
                  <span>Free delivery unlocked for orders within {freeMaxKm} km!</span>
                </>
              ) : (
                <>
                  <Bike aria-hidden="true" />
                  <span>
                    Add {formatPrice(freeProg.left)} more for free delivery (within {freeMaxKm} km) ·
                    delivery up to {maxKm} km
                  </span>
                </>
              )}
            </div>

            {!freeProg.unlocked && (
              <div className="kg-cart__free-bar" aria-hidden="true">
                <div
                  className="kg-cart__free-fill"
                  style={{ width: `${Math.round(freeProg.progress * 100)}%` }}
                />
              </div>
            )}

            <ul className="kg-cart__list">
              {items.map((item) => (
                <li key={item.id} className="kg-cart__row">
                  <div className="kg-cart__info">
                    <p className="kg-cart__name">{item.name}</p>
                    {item.nameHi ? <p className="kg-cart__hi">{item.nameHi}</p> : null}
                    {item.optionLabel && <p className="kg-cart__opt">{item.optionLabel}</p>}
                    {item.addons?.length > 0 && (
                      <p className="kg-cart__opt">+ {item.addons.map((a) => a.name).join(', ')}</p>
                    )}
                    {item.notes && <p className="kg-cart__opt">Note: {item.notes}</p>}
                    <p className="kg-cart__price">{formatPrice(item.unitPrice * item.qty)}</p>
                    {item.qty > 1 && (
                      <p className="kg-cart__opt">{formatPrice(item.unitPrice)} each</p>
                    )}
                  </div>
                  <div className="kg-cart__ops">
                    <div className="kg-cart__qty">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQty(item.id, item.qty - 1)}
                      >
                        <Minus aria-hidden="true" />
                      </button>
                      <span>{item.qty}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQty(item.id, item.qty + 1)}
                      >
                        <Plus aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="kg-cart__trash"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="kg-cart__foot">
              <button
                type="button"
                className={`kg-cart__bill-toggle${billOpen ? ' is-open' : ''}`}
                aria-expanded={billOpen}
                onClick={() => setBillOpen((v) => !v)}
              >
                <span className="kg-cart__bill-label">
                  Grand total
                  <ChevronDown aria-hidden="true" />
                </span>
                <strong>{formatPrice(grandTotal)}</strong>
              </button>

              {billOpen ? (
                <div className="kg-cart__bill" role="region" aria-label="Bill details">
                  <div className="kg-cart__bill-row">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className={`kg-cart__bill-row${freeDelivery ? ' kg-cart__bill-row--free' : ''}`}>
                    <span>
                      Delivery
                      {deliveryKnown && !outOfArea ? (
                        <em> · {distanceKm.toFixed(2)} km</em>
                      ) : null}
                    </span>
                    <span>
                      {!deliveryKnown ? (
                        'Add pin at checkout'
                      ) : outOfArea ? (
                        'Outside 2 km'
                      ) : freeDelivery ? (
                        <span className={`kg-free-badge${justUnlocked ? ' is-unlock' : ''}`}>
                          <Sparkles aria-hidden="true" />
                          Free delivery
                        </span>
                      ) : (
                        formatPrice(deliveryCharge)
                      )}
                    </span>
                  </div>
                  {freeDelivery ? (
                    <p className={`kg-cart__bill-hint kg-cart__bill-hint--free${justUnlocked ? ' is-unlock' : ''}`}>
                      Free delivery unlocked · ₹{freeMin}+ within {freeMaxKm} km
                    </p>
                  ) : null}
                  <div className="kg-cart__bill-row kg-cart__bill-row--total">
                    <span>Grand total</span>
                    <strong>{formatPrice(grandTotal)}</strong>
                  </div>
                </div>
              ) : null}

              <button
                type="button"
                className="btn btn--red kg-cart__checkout"
                onClick={onCheckout}
                disabled={!canCheckout}
              >
                Checkout · {formatPrice(grandTotal)}
              </button>
              <p className="kg-cart__note">{closedNote}</p>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
