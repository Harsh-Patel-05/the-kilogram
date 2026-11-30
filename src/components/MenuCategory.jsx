import { Fragment } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import MenuItem from './MenuItem.jsx';
import { formatPrice, keepUnits } from '../data/menu.js';
import { useCustomize } from '../context/CustomizeContext.jsx';

function SharedPriceCategory({ category }) {
  const { openCustomize } = useCustomize();

  return (
    <>
      <ul className="mc__portions" aria-label="Portion prices for every dish in this list">
        {category.sharedOptions.map((o) => (
          <li key={o.label} className="portion">
            <span className="portion__label">{o.label}</span>
            {o.serves && <span className="portion__serves">{o.serves}</span>}
            <span className="portion__price">{formatPrice(o.price)}</span>
          </li>
        ))}
      </ul>
      <ul className="mc__names mc__names--orderable">
        {category.items.map((item) => (
          <li key={item.name}>
            <span className="mc__dish">
              {item.name}
              {item.nameHi ? <span className="mi__hi">{item.nameHi}</span> : null}
              {item.tag && (
                <span className={`mc__tag mc__tag--${item.tag.toLowerCase()}`}>{item.tag}</span>
              )}
            </span>
            <span className="mc__add-row">
              {category.sharedOptions.map((o) => (
                <button
                  key={o.label}
                  type="button"
                  className="mi__add mc__add-btn"
                  aria-label={`Customize ${item.name} ${o.label}`}
                  onClick={() =>
                    openCustomize({
                      name: item.name,
                      nameHi: item.nameHi || null,
                      categoryId: category.id,
                      options: item.options?.length ? item.options : category.sharedOptions,
                      menuItemId: item.menuItemId || null,
                      posName: item.posName || null,
                      preselectLabel: o.label,
                    })
                  }
                >
                  <span className="mc__add-label">{o.label}</span>
                  <span className="mc__add-price">{formatPrice(o.price)}</span>
                  <Plus aria-hidden="true" />
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function ItemList({ category }) {
  return (
    <ul className="mc__items">
      {category.items.map((item, i) => {
        const showSection = item.section && item.section !== category.items[i - 1]?.section;
        return (
          <Fragment key={item.name}>
            {showSection && (
              <li className="mi-section" aria-hidden="true">
                {item.section}
              </li>
            )}
            <MenuItem item={item} categoryId={category.id} />
          </Fragment>
        );
      })}
    </ul>
  );
}

export default function MenuCategory({
  category,
  headingId,
  open = true,
  onToggle,
  accordion = false,
}) {
  const count = category.items?.length || 0;
  const panelId = `${headingId}-panel`;

  return (
    <article className={`mc${accordion ? ' mc--accordion' : ''}${open ? ' is-open' : ''}`}>
      {accordion ? (
        <button
          type="button"
          className="mc__toggle"
          id={headingId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className="mc__toggle-text">
            <span className="mc__title">{category.title}</span>
            <span className="mc__count">
              {count} {count === 1 ? 'item' : 'items'}
            </span>
          </span>
          <ChevronDown className="mc__chevron" aria-hidden="true" />
        </button>
      ) : (
        <h4 id={headingId} className="mc__title">
          {category.title}
        </h4>
      )}

      <div
        id={panelId}
        className="mc__panel"
        role={accordion ? 'region' : undefined}
        aria-labelledby={headingId}
        hidden={accordion && !open}
      >
        {category.sharedOptions ? <SharedPriceCategory category={category} /> : <ItemList category={category} />}
        {category.note && <p className="mc__note">{keepUnits(category.note)}</p>}
      </div>
    </article>
  );
}
