'use client';
import {useShopping} from '@/components/shopping';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Heart, Search, Sparkles, SlidersHorizontal } from 'lucide-react';
import styles from '@/app/home.module.css';

import { CATEGORIES, storeById, money } from '@/features/catalog/model';
import { validatePublishedFeed, publishedDiscount, publishedStatus, type PublishedOffer } from '@/features/catalog/published-model';
const categories = ['Усі пропозиції', ...CATEGORIES,'Бакалія','Овочі та фрукти'];

export function Offers() {
  const storage=useShopping();
  const [offers,setOffers]=useState<PublishedOffer[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  useEffect(()=>{const controller=new AbortController();fetch('/api/catalog/published',{signal:controller.signal,cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Каталог недоступний');return r.json();}).then(data=>setOffers(validatePublishedFeed(data.offers))).catch(e=>{if(!controller.signal.aborted)setError(String(e.message));}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);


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
    const matchesCategory = category === 'Усі пропозиції' || category === offer.category;
    const query = search.trim().toLocaleLowerCase('uk');
    const matchesSearch = !query || [offer.name, (storeById(offer.storeId)?.name || offer.storeId), offer.category, offer.description].some(value => value.toLocaleLowerCase('uk').includes(query));
    const discount = publishedDiscount(offer);
    const matchesDiscount = discount >= Number(minimumDiscount);
    const matchesFavorite = !favoritesOnly || favorites.includes(offer.id);
    return matchesCategory && matchesSearch && matchesDiscount && matchesFavorite;
  }).sort((a, b) => {
    if (sort === 'discount') return publishedDiscount(b)-publishedDiscount(a);
    if (sort === 'price-asc') return a.priceKop - b.priceKop;
    if (sort === 'price-desc') return b.priceKop - a.priceKop;
    return 0;
  }), [offers, category, search, minimumDiscount, favoritesOnly, favorites, sort]);

  return <>
    <div className={styles.searchBox}>
      <Search size={19} aria-hidden="true" />
      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Шукати магазин, страву чи продукт..." aria-label="Пошук пропозицій" type="search" />
    </div>
    <div className={styles.filterBar} role="group" aria-label="Категорії пропозицій">
      {categories.map(item => <button type="button" key={item} className={category === item ? styles.filterActive : styles.filter} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
    </div>
    <div className={styles.offerTools}>
      <label className={styles.toolSelect}><SlidersHorizontal size={16}/><span>Знижка від</span><select value={minimumDiscount} onChange={e => setMinimumDiscount(e.target.value)} aria-label="Мінімальна знижка"><option value="0">Будь-яка</option><option value="20">20%</option><option value="30">30%</option><option value="40">40%</option></select></label>
      <label className={styles.toolSelect}><span>Сортування</span><select value={sort} onChange={e => setSort(e.target.value as typeof sort)} aria-label="Сортування пропозицій"><option value="recommended">Рекомендовані</option><option value="discount">Найбільша знижка</option><option value="price-asc">Спочатку дешевші</option><option value="price-desc">Спочатку дорожчі</option></select></label>
      <button type="button" className={favoritesOnly ? styles.favoritesActive : styles.favoritesToggle} aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(value => !value)}><Heart size={16} fill={favoritesOnly ? 'currentColor' : 'none'}/> Обране ({favorites.length})</button>
    </div>
    <div className={styles.resultsHeader}><span>Пропозиції <span className={styles.count}>{filtered.length}</span></span><span className={styles.demoHint}>Опубліковані ціни</span></div>
    <p className={styles.liveNotice} aria-live="polite">{notice}</p>
    {loading ? <p role="status">Завантаження каталогу…</p> : error ? <p role="alert">{error} <Link href="/stores">Відкрити каталог</Link></p> : filtered.length ? <div className={styles.offersGrid}>
      {filtered.map(offer => <article key={offer.id} className={styles.offerCard}>
        <div className={`${styles.offerImage} ${styles.mint}`}>
          <span className={styles.discount}>Умовно −{publishedDiscount(offer)}%</span>
          <Link href={`/stores/${offer.storeId}/${offer.id}`}><img referrerPolicy="no-referrer" src={offer.image || offer.photoUrl || offer.illustration} alt={offer.name} width={160} height={150} loading="lazy" style={{objectFit:"contain"}} onError={e=>{if(e.currentTarget.getAttribute("src")!==offer.illustration)e.currentTarget.src=offer.illustration;}}/></Link>
          <span className={styles.star} aria-hidden="true">✦</span>
          <span className={styles.categoryPill}>{offer.category}</span>
          <button type="button" className={favorites.includes(offer.id) ? styles.favoriteActive : styles.favoriteButton} onClick={() => toggleFavorite(offer.id)} aria-label={favorites.includes(offer.id) ? `Прибрати ${offer.name} з обраного` : `Додати ${offer.name} в обране`} aria-pressed={favorites.includes(offer.id)}><Heart size={18} fill={favorites.includes(offer.id) ? 'currentColor' : 'none'}/></button>
        </div>
        <div className={styles.offerInfo}>
          <Link className={styles.vendor} href={`/stores/${offer.storeId}?mode=published`}>✧ {storeById(offer.storeId)?.name || offer.storeId} →</Link>
          <h3><Link href={`/stores/${offer.storeId}/${offer.id}`}>{offer.name}</Link></h3>
          <p>{offer.description} · {offer.weight}</p>
          <details className={styles.offerDetails}><summary>Деталі пропозиції</summary><p>{offer.description}. {publishedStatus(offer)==='expired'?'Акцію завершено.':'Перевіряй актуальність у магазині.'} <a href={offer.sourceUrl} target="_blank" rel="noreferrer">Джерело</a></p></details>
          <div className={styles.offerBottom}><div><strong>{money(offer.priceKop)}</strong><del>{money(offer.oldPriceKop)}</del></div>
            <Link className={styles.offerGo} href={`/stores/${offer.storeId}/${offer.id}`} title="Детальніше про товар" aria-label={`Детальніше про ${offer.name}`}><ArrowUpRight size={20}/></Link>
          </div>
        </div>
      </article>)}
    </div> : <div className={styles.emptyState}><Sparkles size={25}/><h3>Нічого не знайшлося</h3><p>Спробуй змінити пошук, категорію або вимкнути фільтр обраного.</p><button type="button" onClick={() => {setSearch(''); setCategory('Усі пропозиції'); setMinimumDiscount('0'); setFavoritesOnly(false);}}>Очистити фільтри</button></div>}
    <Link className={styles.btnPrimary} href="/stores?mode=published">Переглянути всі товари →</Link>
    <p className={styles.catalogDisclaimer}>* Фото ілюстративні. Знижки Fudo умовні. Опубліковані ціни можуть бути неактуальними. Наявність не підтверджена; демонстраційні замовлення доступні окремо.</p>
  </>;
}
