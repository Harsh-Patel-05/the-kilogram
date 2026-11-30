import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useMenu } from '../context/MenuContext.jsx';
import { publicMenuSections } from '../lib/menuBuild.js';
import { jumpToMenuGroup } from '../lib/menuNav.js';
import bhajiPau from '../assets/food/bhaji-pau.webp';
import pulao from '../assets/food/pulao.webp';
import paneer from '../assets/food/paneer-butter-masala.webp';
import chinese from '../assets/food/paneer-chilly.webp';
import './PopularItems.css';

/** Original site blurbs — keep familiar copy. */
const SECTION_META = {
  'bhaji-pau': {
    img: bhajiPau,
    alt: 'Bhaji with toasted pau',
    blurb: 'Regular, Jain, Swaminarayan, paneer or our special bhaji. Add pau by the 6 or 12.',
  },
  pulao: {
    img: pulao,
    alt: 'Vegetable pulao',
    blurb: 'From regular and Jain to Kashmiri and dry fruit pulao, by the half kilo or kilo.',
  },
  chinese: {
    img: chinese,
    alt: 'Indo-Chinese dish',
    blurb: 'Manchurian, paneer chilly, crispy corn, chilli potato and hot soups.',
  },
  punjabi: {
    img: paneer,
    alt: 'Paneer curry',
    blurb: 'Fifteen veg tadka dishes like veg kadai, dum aloo and chana masala.',
  },
};

export default function PopularItems() {
  const { menuGroups, loading, error } = useMenu();

  const cards = useMemo(() => {
    return publicMenuSections(menuGroups).map((group) => {
      const meta = SECTION_META[group.id] || {};
      return {
        id: group.id,
        name: group.label,
        text: meta.blurb || 'Fresh from our kitchen — pick your portion and order online.',
        img: meta.img,
        alt: meta.alt || group.label,
      };
    });
  }, [menuGroups]);

  if (loading || error || !cards.length) return null;

  return (
    <section className="section popular" aria-labelledby="popular-title">
      <div className="container">
        <div className="section-head popular__head" data-reveal>
          <p className="eyebrow">Start here</p>
          <h2 id="popular-title" className="section-title">
            The ones people <em>keep ordering</em>
          </h2>
          <p className="section-sub">Not sure what to get? Jump into a live menu section.</p>
        </div>

        <ul className="popular__list h-scroll" data-reveal>
          {cards.map((f) => {
            const onClick = (e) => {
              e.preventDefault();
              jumpToMenuGroup(f.id);
            };

            return (
              <li key={f.id} className="popular__item">
                <article className="pcard">
                  <div className="pcard__media">
                    {f.img ? (
                      <img src={f.img} alt={f.alt} width="360" height="300" loading="lazy" decoding="async" />
                    ) : null}
                  </div>
                  <div className="pcard__body">
                    <h3 className="pcard__name">{f.name}</h3>
                    <p className="pcard__text">{f.text}</p>
                    <div className="pcard__foot">
                      <a className="pcard__link" href="#menu" onClick={onClick}>
                        View menu
                        <span className="visually-hidden"> for {f.name}</span>
                        <ArrowRight aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
