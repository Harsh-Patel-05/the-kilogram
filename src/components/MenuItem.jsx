import { Fragment } from 'react';
import { Plus } from 'lucide-react';
import { formatPrice, keepUnits } from '../data/menu.js';
import { useCustomize } from '../context/CustomizeContext.jsx';

function Name({ item }) {
  const parts = item.name.split(' + ');
  return (
    <span className="mi__name">
      {item.section && <span className="visually-hidden">{item.section}: </span>}
      {parts.length > 1
        ? parts.map((part, i) => (
            <Fragment key={part}>
              {i > 0 && ' '}
              <span className="nowrap">
                {i > 0 && '+ '}
                {part}
              </span>
            </Fragment>
          ))
        : keepUnits(item.name)}
      {item.nameHi ? <span className="mi__hi">{item.nameHi}</span> : null}
    </span>
  );
}

/** Make portion labels readable: 500 gm, 1 kg, 6 pcs, etc. */
function portionLabel(label) {
  const raw = String(label || '').trim();
  if (!raw) return 'Regular';
  if (/^regular$/i.test(raw)) return 'Regular';
  if (/^\d+\s*pcs?$/i.test(raw)) return raw.replace(/\s+/g, '\u00A0');
  return keepUnits(raw);
}

export default function MenuItem({ item, cols, categoryId }) {
  const { openCustomize } = useCustomize();

  const open = (preselectLabel = null) => {
    openCustomize({
      name: item.name,
      nameHi: item.nameHi || null,
      categoryId: categoryId || null,
      section: item.section || null,
      options: item.options || null,
      basePrice: item.price,
      menuItemId: item.menuItemId || null,
      posName: item.posName || null,
      preselectLabel,
    });
  };

  if (item.options?.length) {
    return (
      <li className={`mi mi--sized mi--opts-${Math.min(item.options.length, 3)}`}>
        <Name item={item} />
        <div className="mi__opts" role="group" aria-label={`${item.name} portions`}>
          {item.options.map((o) => {
            const label = portionLabel(o.label);
            return (
              <button
                key={o.label}
                type="button"
                className="mi__size"
                onClick={() => open(o.label)}
                aria-label={`Add ${item.name} ${label} for ${formatPrice(o.price)}`}
              >
                <span className="mi__size-label">{label}</span>
                <span className="mi__size-price">
                  {formatPrice(o.price)}
                  <Plus aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </li>
    );
  }

  return (
    <li className="mi mi--single">
      <Name item={item} />
      <span className="mi__leader" aria-hidden="true" />
      <button
        type="button"
        className="mi__price mi__add"
        onClick={() => open(null)}
        aria-label={`Add ${item.name} for ${formatPrice(item.price)}`}
      >
        {formatPrice(item.price)}
        <Plus aria-hidden="true" />
      </button>
    </li>
  );
}
