import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, Search, ShoppingCart, Smile } from 'lucide-react';
import { Offers } from '@/components/home/offers';
import { StoreDirectory } from '@/features/catalog/store-directory';
import { Reviews } from '@/components/home/reviews';
import styles from './home.module.css';

export default function Home() {
  return <main className={styles.home}>
    <section className={`${styles.hero} site-container`} aria-labelledby="hero-heading">
      <div className={styles.heroCopy}>
        <span className={styles.eyebrowPill}><span className={styles.liveDot}/> Новий погляд на вечірні покупки</span>
        <h1 id="hero-heading">Смачно їж.<br/><span>Менше витрачай.</span></h1>
        <p>Знаходь смачну їжу зі знижками наприкінці дня. Забирай свій набір, об&apos;єднуйся з друзями з гуртожитку.</p>
        <div className={styles.heroButtons}>
          <Link className={styles.btnPrimary} href="/#offers">Знайти щось смачне <ArrowRight size={17}/></Link>
          <Link className={styles.textLink} href="/#how-it-works">Як це працює <ArrowRight size={15}/></Link>
        </div>
        <div className={styles.heroBenefits}>
          <span><Check size={13}/> Вигідні ціни</span>
          <span><Check size={13}/> Свіжа їжа</span>
          <span><Check size={13}/> Менше відходів</span>
        </div>
      </div>
      <div className={styles.heroVisual} aria-label="Демонстраційна картка вечірньої пропозиції">
        <div className={styles.heroVisualCircle}/>
        <span className={styles.heroSun} aria-hidden="true">✳</span>
        <span className={styles.heroSparkle} aria-hidden="true">✦</span>
        <div className={styles.floatNote}><span>🌿</span><span><strong>Добрі покупки</strong><small>Їжа зі знижкою</small></span></div>
        <div className={styles.heroProductCard}>
          <div className={styles.heroProductTop}><span>Вибір вечора</span><span>♡</span></div>
          <div className={styles.heroFood} aria-hidden="true">🥗</div>
          <div className={styles.heroProductDetails}><small>Свіже та смачне</small><strong>Вечірній набір</strong><div><b>89 грн</b><del>185 грн</del><span>−52%</span></div></div>
        </div>
        <div className={styles.floatSuccess}><span>✓</span><div><strong>Забрали з користю</strong><small>Більше їжі — менше втрат</small></div></div>
      </div>
    </section>

    <section className={styles.offersSection} id="offers" aria-labelledby="offers-title">
      <div className="site-container">
        <div className={styles.sectionLabel}>Смачні знахідки поруч</div>
        <div className={styles.titleRow}><div><h2 id="offers-title">Вигідне на сьогодні <span className={styles.orangeStar}>✳</span></h2><p>Обирай те, що смакує. Усі пропозиції нижче — демонстраційні приклади.</p></div><span className={styles.updateBadge}>✦ Демо-пропозиції</span></div>
        <Offers />
      </div>
    </section>

    <StoreDirectory />

    <section className={`${styles.howSection} site-container`} id="how-it-works" aria-labelledby="how-title">
      <div className={styles.centerHeading}><div className={styles.sectionLabel}>Так просто</div><h2 id="how-title">Три кроки до вигідної вечері</h2><p>Більше смаку у твоєму дні, менше зайвих витрат.</p></div>
      <div className={styles.stepsGrid}>
        <div className={styles.stepItem}><div className={`${styles.stepIcon} ${styles.greenIcon}`}><Search size={43} strokeWidth={1.7}/></div><span>01</span><h3>Знайди пропозицію</h3><p>Переглядай вечірні набори та знижки у магазинах поруч.</p></div>
        <div className={styles.stepArrow} aria-hidden="true">······ →</div>
        <div className={styles.stepItem}><div className={`${styles.stepIcon} ${styles.yellowIcon}`}><ShoppingCart size={43} strokeWidth={1.7}/></div><span>02</span><h3>Обери набір</h3><p>Додай його до кошика або заплануй спільне замовлення з друзями.</p></div>
        <div className={styles.stepArrow} aria-hidden="true">······ →</div>
        <div className={styles.stepItem}><div className={`${styles.stepIcon} ${styles.pinkIcon}`}><Smile size={43} strokeWidth={1.7}/></div><span>03</span><h3>Забери й смакуй</h3><p>Забирай у зазначений час і насолоджуйся смачною їжею.</p></div>
      </div>
    </section>

    <section className={`${styles.groupBanner} site-container`} aria-labelledby="group-title">
      <div className={styles.groupCopy}><div className={styles.bannerEyebrow}>Для студентів</div><h2 id="group-title">Разом замовляти —<br/><span>ще вигідніше.</span></h2><p>Живеш у гуртожитку? Об&apos;єднуйтеся з сусідами, формуйте одне групове замовлення та діліть смаколики й витрати.</p><Link href="/group-orders" className={styles.whiteButton}>Обрати їжу для компанії <ArrowRight size={17}/></Link><small>Групове замовлення тестується — поки це демо без реальної оплати.</small></div>
      <div className={styles.groupArt} aria-hidden="true"><span className={styles.pizza}>🍕</span><div className={styles.orderNote}><div><strong>Група «Наш поверх»</strong><span>🟢</span></div><div className={styles.avatars}><i>О</i><i>М</i><i>А</i><i>+3</i></div><small>4 з 6 учасників</small><div className={styles.progress}><span/></div><small>До завершення збору · демо</small></div><span className={styles.bannerStar}>✳</span></div>
    </section>

    <section className={`${styles.impactSection} site-container`} aria-labelledby="impact-title">
      <div className={styles.impactIntro}><div className={styles.sectionLabel}>Цінність fudo.</div><h2 id="impact-title">Кожна вигідна покупка має <span>подвійний ефект.</span></h2><p>Ти економиш бюджет, а магазин отримує шанс реалізувати продукти, які інакше могли б залишитися непроданими.</p></div>
      <div className={styles.impactGrid}><article><span>₴</span><h3>Економія</h3><p>Знижена ціна допомагає планувати покупки та витрачати менше.</p></article><article><span>♻</span><h3>Менше відходів</h3><p>Порятунок їжі підтримує відповідальне споживання.</p></article><article><span>⌂</span><h3>Поруч із тобою</h3><p>Знаходь пропозиції локальних магазинів і забирай у погоджений час.</p></article></div>
      <p className={styles.impactDisclaimer}>Це опис принципів платформи, а не статистика фактично врятованих продуктів.</p>
    </section>

    <section className={`${styles.faqSection} site-container`} aria-labelledby="faq-title"><div className={styles.centerHeading}><div className={styles.sectionLabel}>Поширені запитання</div><h2 id="faq-title">Як користуватися fudo.?</h2><p>Коротко про головне перед першою покупкою.</p></div><div className={styles.faqList}>
      <details><summary>Звідки беруться знижки?</summary><p>У прототипі показані демонстраційні пропозиції. У робочій версії вони мають надходити від магазинів через каталог або партнерський кабінет.</p></details>
      <details><summary>Чи можна оплатити замовлення на сайті?</summary><p>Наразі оплата не підключена. Прототип демонструє сценарій пошуку й вибору пропозиції; реальні платежі потребують окремої безпечної інтеграції.</p></details>
      <details><summary>Як забрати товар?</summary><p>У повному сценарії магазин вказує адресу, наявність і часовий інтервал самовивозу. Демонстраційні картки ще не мають підтверджених графіків видачі.</p></details>
      <details><summary>Чи працюють групові замовлення?</summary><p>На сайті є демонстраційний розділ групових замовлень. Спільна синхронізація учасників і реальна оплата ще не підключені.</p></details>
    </div></section>

    <Reviews />

    <section className={`${styles.bottomCta} site-container`}><div><span>🌿 Не дай хорошій їжі пропасти</span><h2>Смакуй більше. Марнуй менше.</h2></div><Link href="/#offers" className={styles.btnPrimary}>Переглянути пропозиції <ArrowRight size={17}/></Link></section>

    <footer className={styles.footer}><div className="site-container"><div className={styles.footerColumns}><div className={styles.footerBrand}><Link href="/" aria-label="Fudo — на головну"><Image src="/brand/fudo-logo-footer.png" alt="fudo." width={1030} height={245}/></Link><p>Смачні рішення для щоденних покупок.<br/>Менше харчових відходів. Більше можливостей для студентів.</p><strong>Смачно. Вигідно. Без марнування.</strong></div><div><h3>Навігація</h3><Link href="/#offers">Пропозиції</Link><Link href="/#how-it-works">Як це працює</Link><Link href="/group-orders">Групові замовлення</Link><Link href="/#reviews">Відгуки</Link></div><div><h3>Можливості</h3><Link href="/maps">Карта магазинів ↗</Link><Link href="/settings">Налаштування</Link><Link href="/register">Для користувачів</Link></div><div><h3>Про проєкт</h3><p>Fudo — навчальний стартап команди студентів Львівської політехніки.</p><Link href="/settings/about">Про нас</Link><Link href="/settings/about/privacy">Політика конфіденційності</Link></div></div><div className={styles.footerBottom}><span>© {new Date().getFullYear()} fudo. Усі права захищено.</span><span>Створено з турботою про їжу 🌿</span></div></div></footer>
  </main>;
}
