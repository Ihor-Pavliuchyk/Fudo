# Fudo Communities — звіт перевірки, етап 1

База: `FUDO_4_UPGRADE.zip` (корінь `fudo_3_upgrade`). Перевірено вихідний код, не використано завантажений `.env`. Залежності з наданого Windows-архіву розпаковані лише у внутрішнє середовище QA. Node.js 22.16.0, Prisma 7.10.1, Next.js 15.5.31.

## Фактично виконано

| Перевірка | Результат |
|---|---|
| `prisma generate` | Успішно, Prisma Client 7.10.1, включно з новими моделями |
| `prisma validate` | Схема валідна |
| `tsc --noEmit --incremental false` | Код завершення 0 |
| `node --experimental-strip-types --test tests/*.test.mjs` | 42/42; 36 попередніх і 6 нових тестів, 0 failures |
| `scripts/check-communities-pglite.mjs` | 12/12 сценаріїв сервісу з реальним Prisma Client і PrismaPg через тимчасовий локальний PGlite socket |
| Production Next.js build | Не пройдено через відсутність Linux SWC і DNS/мережевого доступу до npm registry |
| Browser E2E та мобільний вигляд | Не виконано, оскільки Next.js не вдалося скомпілювати в середовищі QA |
| Docker PostgreSQL, db push поверх старої БД, перезапуск із томом | Не перевірено: Docker/PostgreSQL server не встановлені в середовищі QA |
| Справжні паралельні транзакції на сервері PostgreSQL | Не перевірено: PGlite тестувався з одним з'єднанням. Окремий сценарій додано до `scripts/check-communities.mjs` для реальної тестової БД |

Prisma generate/validate працювали з локальним WASM-механізмом CLI; щоб CLI не намагався завантажити відсутній Linux schema engine, для цих двох команд було вказано шлях до наявного Windows engine. Бінарний файл Windows не виконувався. Це лише обхід для перевірки в QA, не зміна стартового скрипта і не доказ успішного `db push`. У Windows запускай штатний START_FUDO.cmd.

## Нові автоматичні перевірки (6)

1. Чотири комбінації типів і приватності.
2. Валідація назви, категорії, ліміту, магазина, дати, заборона підробки ownerId/dormitoryKey.
3. Валідація дій, ролей і коду запрошення.
4. Обчислення відкритого, заповненого, закритого та архівного стану.
5. Права керування та дозвіл створення наборів.
6. Контракти спільного модуля, навігації та схеми.

## Сценарії Prisma/PGlite (12)

1. Створення чотирьох типів об'єднань.
2. Публічний пошук, приховування приватних записів та списків учасників від сторонніх.
3. Вступ другого користувача з іншим ID, повторний вступ не дублюється.
4. Ролі, заборонені дії, передача власності.
5. Хешування одноразового запрошення, відмова при повторному використанні.
6. Запрошення в приватну одноразову групу.
7. Відмова при перевищенні ліміту.
8. Вихід звільняє місце.
9. Закриття за дедлайном, архів, приховування архіву від сторонніх.
10. Вкладений набір, доступ, скасування та історія.
11. Приватний батьківський запис не допускає публічного набору.
12. Редагування, налаштування, вихід і архів.

PGlite — ізольований PostgreSQL-compatible WASM engine, схему QA таблиць створено вручну відповідно до Prisma-моделей; використано справжні запити з production service, але це не тест NextAuth сесій у браузері і не повна перевірка Docker-міграції. Тестові акаунти та записи видалено після перевірки. Справжні банківські платежі не виконувались.

## Ручне приймання на Windows

Запусти `START_FUDO.cmd`, перевір два акаунти, приватні та публічні записи, мобільний вигляд, переходи та старі модулі за README_COMMUNITIES.md. Після локального тесту виконай `npm.cmd run build` і погодь зміни з командою перед merge. Якщо база містить цінні дані — зроби backup.

## Змінені та нові файли

### Нові файли

- `COMMUNITIES_TEST_REPORT.md`
- `README_COMMUNITIES.md`
- `app/api/communities/[id]/route.ts`
- `app/api/communities/dormitories/route.ts`
- `app/api/communities/route.ts`
- `app/communities/[id]/page.tsx`
- `app/communities/page.tsx`
- `features/communities/client.tsx`
- `features/communities/communities.module.css`
- `features/communities/model.ts`
- `features/communities/service.ts`
- `scripts/check-communities-pglite.mjs`
- `scripts/check-communities.mjs`
- `tests/communities.test.mjs`

### Змінені файли

- `.gitignore`
- `DATABASE_UA.md`
- `README.md`
- `app/api/map/groups/route.ts`
- `app/api/map/people/route.ts`
- `app/api/map/presence/route.ts`
- `app/globals.css`
- `app/maps/page.tsx`
- `components/map/StoreMap.tsx`
- `components/site-header.tsx`
- `package.json`
- `prisma/schema.prisma`

Решта 119 вихідних файлів у ZIP збережені без змін. З архіву прибрано лише локальні залежності, секрети, згенеровані файли та кеші.
