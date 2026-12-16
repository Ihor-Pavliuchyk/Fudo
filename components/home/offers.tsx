'use client';
import {useShopping} from '@/components/shopping';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Heart, Search, Sparkles, SlidersHorizontal } from 'lucide-react';
import styles from '@/app/home.module.css';

type Kind = 'Випічка' | 'Готові страви' | 'Овочі та фрукти' | 'Продуктові набори';
type Offer = { id: string; name: string; vendor: string; kind: Kind; emoji: string; price: number; oldPrice: number; gradient: string; short: string };

// Демонстраційні дані для верстки Нестора: реальні магазинні акції поки не підключені.
const offers: Offer[] = [
  { id:'buns', name:'Вечірній набір випічки', vendor:'Пекарня поруч', kind:'Випічка', emoji:'🥐', price:69, oldPrice:144, gradient:'peach', short:'Круасани та булочки' },
  { id:'dinner', name:'Готова вечеря', vendor:'Смачна перерва', kind:'Готові страви', emoji:'🍱', price:99, oldPrice:165, gradient:'lavender', short:'Готовий набір на вечір' },
  { id:'produce', name:'Набір овочів та фруктів', vendor:'Зелений кошик', kind:'Овочі та фрукти', emoji:'🥑', price:79, oldPrice:172, gradient:'mint', short:'Сезонні продукти' },
  { id:'groceries', name:'Сюрприз-бокс продуктів', vendor:'Маркет Щодня', kind:'Продуктові набори', emoji:'🛍️', price:119, oldPrice:259, gradient:'butter', short:'Різні продукти дня' },
  { id:'pizza', name:'Вечірній ланч-бокс', vendor:'Тепла кухня', kind:'Готові страви', emoji:'🍕', price:109, oldPrice:227, gradient:'rose', short:'Смачний набір для студента' },
  { id:'bread', name:'Хлібний кошик', vendor:'Добрий хліб', kind:'Випічка', emoji:'🥖', price:55, oldPrice:120, gradient:'sand', short:'Свіжа випічка до вечора' },
];
const categories = ['Усі пропозиції', 'Випічка', 'Готові страви', 'Овочі та фрукти', 'Продуктові набори'] as const;

export function Offers() {
  const storage=useShopping();

  const [category, setCategory] = useState<string>('Усі пропозиції');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'recommended' | 'discount' | 'price-asc' | 'price-desc'>('recommended');
  const [minimumDiscount, setMinimumDiscount] = useState('0');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    try { setFavorites(JSON.parse(storage.getItem('fudo-home-favorites') || '[]')); } catch { setFavorites([]); }
  }, []);
  function toggleFavorite(id: string) {
    const wasFavorite = favorites.includes(id);
    const next = wasFavorite ? favorites.filter(item => item !== id) : [...favorites, id];
    setFavorites(next);
    storage.setItem('fudo-home-favorites', JSON.stringify(next));
    setNotice(wasFavorite ? 'Пропозицію видалено з обраного.' : 'Пропозицію збережено в обраному.');
  }
  const filtered = useMemo(() => offers.filter(offer => {
    const matchesCategory = category === 'Усі пропозиції' || category === offer.kind;
    const query = search.trim().toLocaleLowerCase('uk');
    const matchesSearch = !query || [offer.name, offer.vendor, offer.kind, offer.short].some(value => value.toLocaleLowerCase('uk').includes(query));
    const discount = Math.round((1 - offer.price / offer.oldPrice) * 100);
    const matchesDiscount = discount >= Number(minimumDiscount);
    const matchesFavorite = !favoritesOnly || favorites.includes(offer.id);
    return matchesCategory && matchesSearch && matchesDiscount && matchesFavorite;
  }).sort((a, b) => {
    if (sort === 'discount') return (1-b.price/b.oldPrice) - (1-a.price/a.oldPrice);
    if (sort === 'price-asc') return a.price - b.price;
    if (sort === 'price-desc') return b.price - a.price;
    return 0;
  }), [category, search, minimumDiscount, favoritesOnly, favorites, sort]);

  return <>
    <div className={styles.searchBox}>
      <Search size={19} aria-hidden="true" />
      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Шукати магазин, страву чи продукт..." aria-label="Пошук пропозицій" type="search" />
    </div>
    <div className={styles.filterBar} role="group" aria-label="Категорії пропозицій">
      {categories.map(item => <button type="button" key={item} className={category === item ? styles.filterActive : styles.filter} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
    </div>
    <div className={styles.offerTools}>
      <label className={styles.toolSelect}><SlidersHorizontal size={16}/><span>Знижка від</span><select value={minimumDiscount} onChange={e => setMinimumDiscount(e.target.value)} aria-label="Мінімальна знижка"><option value="0">Будь-яка</option><option value="20">20%</option><option value="30">30%</option><option value="40">40%</option><option value="50">50%</option></select></label>
      <label className={styles.toolSelect}><span>Сортування</span><select value={sort} onChange={e => setSort(e.target.value as typeof sort)} aria-label="Сортування пропозицій"><option value="recommended">Рекомендовані</option><option value="discount">Найбільша знижка</option><option value="price-asc">Спочатку дешевші</option><option value="price-desc">Спочатку дорожчі</option></select></label>
      <button type="button" className={favoritesOnly ? styles.favoritesActive : styles.favoritesToggle} aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(value => !value)}><Heart size={16} fill={favoritesOnly ? 'currentColor' : 'none'}/> Обране ({favorites.length})</button>
    </div>
    <div className={styles.resultsHeader}><span>Пропозиції <span className={styles.count}>{filtered.length}</span></span><span className={styles.demoHint}>Демонстраційний каталог</span></div>
    <p className={styles.liveNotice} aria-live="polite">{notice}</p>
    {filtered.length ? <div className={styles.offersGrid}>
      {filtered.map(offer => <article key={offer.id} className={styles.offerCard}>
        <div className={`${styles.offerImage} ${styles[offer.gradient]}`}>
          <span className={styles.discount}>−{Math.round((1-offer.price/offer.oldPrice)*100)}%</span>
          <div className={styles.emojiDisc} aria-hidden="true">{offer.emoji}</div>
          <span className={styles.star} aria-hidden="true">✦</span>
          <span className={styles.categoryPill}>{offer.kind}</span>
          <button type="button" className={favorites.includes(offer.id) ? styles.favoriteActive : styles.favoriteButton} onClick={() => toggleFavorite(offer.id)} aria-label={favorites.includes(offer.id) ? `Прибрати ${offer.name} з обраного` : `Додати ${offer.name} в обране`} aria-pressed={favorites.includes(offer.id)}><Heart size={18} fill={favorites.includes(offer.id) ? 'currentColor' : 'none'}/></button>
        </div>
        <div className={styles.offerInfo}>
          <span className={styles.vendor}>✧ {offer.vendor}</span>
          <h3>{offer.name}</h3>
          <p>{offer.short} · демонстрація</p>
          <details className={styles.offerDetails}><summary>Деталі пропозиції</summary><p>{offer.short}. Приклад умов: резервування онлайн та самовивіз у вказаний магазин. Фактична наявність і час видачі не підключені.</p></details>
          <div className={styles.offerBottom}><div><strong>{offer.price} грн</strong><del>{offer.oldPrice} грн</del></div>
            <Link className={styles.offerGo} href="/maps" title="Переглянути карту магазинів" aria-label={`Знайти магазини для пропозиції «${offer.name}»`}><ArrowUpRight size={20}/></Link>
          </div>
        </div>
      </article>)}
    </div> : <div className={styles.emptyState}><Sparkles size={25}/><h3>Нічого не знайшлося</h3><p>Спробуй змінити пошук, категорію або вимкнути фільтр обраного.</p><button type="button" onClick={() => {setSearch(''); setCategory('Усі пропозиції'); setMinimumDiscount('0'); setFavoritesOnly(false);}}>Очистити фільтри</button></div>}
    <p className={styles.catalogDisclaimer}>* Назви, ціни, асортимент і знижки вище — приклади для демонстрації дизайну. Це не підтверджені акції магазинів. Реальні пропозиції та онлайн-кошик ще розробляються.</p>
  </>;
}
