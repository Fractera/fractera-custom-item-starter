// СТОРОЖ МАРШРУТОВ (node step 314-2): файлы маршрутов элемента — ЗАКРЫТЫЙ СПИСОК.
//
// ✗ Измерено на узле (шаг 298): 300 страниц отдельными `page.tsx` собирались 1252 с, те же 300 страниц одним шаблоном —
// 98 с. Каждый файл маршрута Next компилирует отдельно, и сборка растёт от ЧИСЛА ФАЙЛОВ, а не страниц. Поэтому у ветки в
// коде только корень (`layout.tsx`, `page.tsx`) и один ребёнок `[slug]/page.tsx`; новая страница — это ПАПКА ДАННЫХ
// `<ветка>/_pages/<slug>/` (`meta.json` + `<язык>.json`), а не новый файл маршрута (навык `.claude/skills/build-skills/skills/use-page-tree`).
//
// Файл вне списка — отказ сборки. Новая ВЕТКА (новый корень) — решение человека: строка сюда вместе с причиной.
// 🛑 Папка `pages/` в корне — Pages Router Next: любая папка там стала бы маршрутом. Запрещена.
import { readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const ROUTE_FILE = /^(page|route|layout|default|template|sitemap|robots|manifest)\.(tsx?|jsx?)$/

const ALLOWED = new Map([
  // корень приложения
  ['app/layout.tsx', 'корневой макет'],
  ['app/sitemap.ts', 'карта сайта — из дерева данных'],
  ['app/robots.ts', 'robots.txt'],
  ['app/manifest.ts', 'манифест PWA'],
  ['app/favicon.ico/route.ts', 'значок сайта'],
  ['app/og-default.png/route.ts', 'картинка соцсетей по умолчанию'],
  ['app/llms.txt/route.ts', 'карта для ИИ-агентов'],
  ['app/llms-full.txt/route.ts', 'полные тексты для ИИ-агентов'],
  ['app/[lang]/layout.tsx', 'макет языка: <html>, шапка, подвал'],
  ['app/shell-kit/[file]/route.ts', 'файлы инструмента ядра «Оболочка проекта» через адрес элемента (узел 727-2; владелец 2026-11-12: «Да, берём A»)'],
  ['app/[lang]/llms.txt/route.ts', 'карта для ИИ-агентов на языке'],
  ['app/[lang]/llms-full.txt/route.ts', 'полные тексты для ИИ-агентов на языке'],
  ['app/[lang]/manifest.webmanifest/route.ts', 'манифест на языке'],
  // ветка «публичная»
  ['app/[lang]/(publicLayer)/page.tsx', 'КОРЕНЬ публичной ветки — главная'],
  ['app/[lang]/(publicLayer)/index.md/route.ts', 'главная для агентов (markdown)'],
  ['app/[lang]/(publicLayer)/[slug]/page.tsx', 'РЕБЁНОК публичной ветки — все страницы _pages/'],
  ['app/[lang]/(publicLayer)/[slug]/index.md/route.ts', 'markdown-двойник любого ребёнка публичной ветки'],
  // сниппеты страниц (шаг узла 458-3; владелец 2026-10-12: «Картинка рядом со страницей»): PNG при первом запросе, без пересборки
  ['app/[lang]/(publicLayer)/snippet.png/route.ts', 'сниппет главной'],
  ['app/[lang]/(publicLayer)/[slug]/snippet.png/route.ts', 'сниппет любого ребёнка публичной ветки'],
  // ветка «артефакты» (шаг ядра 968-G1a-1; Рома, Telegram 1168: «…app/[lang]/artifacts/<id>, верно? … это статические страницы», 1295:
  // «публичный артефакт предполагает создание структуры оптимизированной для поискового продвижения … сниппет, заголовок описание»):
  // запись базы под одним шаблоном маршрута, а не папка _pages/ — адрес у каждого артефакта свой, страница статическая
  ['app/[lang]/(publicLayer)/artifacts/[id]/page.tsx', 'страница артефакта: публичный — всем и поиску, приватный — ни слова без входа (968-G1a-1)'],
  ['app/[lang]/(publicLayer)/artifacts/page.tsx', 'список публичных артефактов — уровень, на который ведёт крошка артефакта (975)'],
  ['app/[lang]/(publicLayer)/artifacts/index.md/route.ts', 'markdown-двойник списка публичных артефактов (975)'],
  ['app/[lang]/(publicLayer)/artifacts/[id]/page.pdf/route.ts', 'PDF публичного артефакта: A4, широкая версия с дизайном, печатает принтер узла (976)'],
  ['app/[lang]/(publicLayer)/artifacts/[id]/cover.png/route.ts', 'обложка страницы публичного артефакта, два к одному; приватный — 404 (975)'],
  ['app/[lang]/(publicLayer)/artifacts/[id]/index.md/route.ts', 'markdown-двойник публичного артефакта для агентов (968-G1a-1)'],
  ['app/[lang]/(publicLayer)/artifacts/[id]/snippet.png/route.ts', 'сниппет публичного артефакта для ленты мессенджера (968-G1a-1)'],
  ['app/api/own-service-props/route.ts', 'паспорт элемента — главная дверь (шаг узла 417; владелец 2026-10-06: «сервер который возвращает этот файл наружу, пока … без ключа»)'],
  ['app/api/a2a/route.ts', 'конечная точка A2A (привязка JSON-RPC, A2A v1.0; владелец 2026-10-05: «сейчас, делай конечную точку A2A»)'],
  ['app/.well-known/agent-card.json/route.ts', 'визитка A2A элемента (спецификация A2A v1.0, шаг узла 406-3)'],
  ['app/api/a2a/tasks/[id]/route.ts', 'ответ агента элемента в задачу A2A (шаг узла 409-2; владелец 2026-10-05: «Разрешить дверь»)'],
  // защищённый слой: четыре ветки-категории
  ['app/[lang]/(protectedLayer)/layout.tsx', 'слой закрыт от поиска'],
  ['app/[lang]/(protectedLayer)/account/layout.tsx', 'замок ветки account'],
  ['app/[lang]/(protectedLayer)/account/page.tsx', 'КОРЕНЬ ветки account'],
  ['app/[lang]/(protectedLayer)/account/[...slug]/page.tsx', 'РЕБЁНОК ветки account: страница и страница в папке роли (402)'],
  ['app/[lang]/(protectedLayer)/staff/layout.tsx', 'замок ветки staff'],
  ['app/[lang]/(protectedLayer)/staff/page.tsx', 'КОРЕНЬ ветки staff'],
  ['app/[lang]/(protectedLayer)/staff/[...slug]/page.tsx', 'РЕБЁНОК ветки staff: страница и страница в папке роли (402)'],
  ['app/[lang]/(protectedLayer)/finance/layout.tsx', 'замок ветки finance'],
  ['app/[lang]/(protectedLayer)/finance/page.tsx', 'КОРЕНЬ ветки finance'],
  ['app/[lang]/(protectedLayer)/finance/[...slug]/page.tsx', 'РЕБЁНОК ветки finance: страница и страница в папке роли (402)'],
  // 778 (владелец 2026-11-17: «нужно внести маршрут в котором будет храниться Telegram мини app для этого элемента»): ветка tg.
  ['app/[lang]/(protectedLayer)/tg/layout.tsx', 'замок ветки tg — Mini App элемента в Telegram (778)'],
  ['app/[lang]/(protectedLayer)/tg/page.tsx', 'КОРЕНЬ ветки tg — Mini App элемента в Telegram (778)'],
  ['app/[lang]/(protectedLayer)/tg/[...slug]/page.tsx', 'РЕБЁНОК ветки tg: экраны Mini App — папки _pages (778)'],
  ['app/[lang]/(protectedLayer)/admin/layout.tsx', 'замок ветки admin'],
  ['app/[lang]/(protectedLayer)/admin/page.tsx', 'КОРЕНЬ ветки admin'],
  ['app/[lang]/(protectedLayer)/admin/[...slug]/page.tsx', 'РЕБЁНОК ветки admin: страница и страница в папке роли (402)'],
  // 711-4 (владелец 2026-11-09: «прямо в шаблоне изначально раздел прототипы дизайна»): ветка прототипов дизайна, только архитектор.
  ['app/[lang]/(protectedLayer)/prototypes/layout.tsx', 'замок ветки prototypes: архитектор и свой админ элемента (711-4; 950-2)'],
  ['app/[lang]/(protectedLayer)/prototypes/page.tsx', 'КОРЕНЬ ветки prototypes: список прототипов дизайна (711-4)'],
  ['app/[lang]/(protectedLayer)/prototypes/[slug]/page.tsx', 'РЕБЁНОК ветки prototypes: прототип со своей копией токенов (711-4)'],
  // ветка «design» (шаг ядра 950-2; Рома, Telegram 531: «нужно ли … создать соответствующую вкладку прототипа дизайна?»; план — «Да»)
  ['app/[lang]/(protectedLayer)/design/layout.tsx', 'замок ветки design: архитектор и свой админ элемента (950-2)'],
  ['app/[lang]/(protectedLayer)/design/page.tsx', 'КОРЕНЬ ветки design: мастерская дизайна — облик своего сайта и дизайны проектов (950-2)'],
  ['app/[lang]/(protectedLayer)/design/[...slug]/page.tsx', 'РЕБЁНОК ветки design: облик, проекты, библиотека, экраны заходов без папки (950-2)'],
  // ветка «browser» (шаг ядра 1012-2; Рома, Telegram 4615, 4664: своя ветка рядом с tg/ и design/, внутри Telegram)
  ['app/[lang]/(protectedLayer)/browser/layout.tsx', 'замок ветки browser: архитектор и свой админ элемента (1012-2)'],
  ['app/[lang]/(protectedLayer)/browser/page.tsx', 'КОРЕНЬ ветки browser: «Работа в браузере» — переключатель и живое состояние (1012-2)'],
  ['app/[lang]/(protectedLayer)/browser/[...slug]/page.tsx', 'РЕБЁНОК ветки browser: причина, журнал, подключение (1012-2)'],
  // ветка «mail» (шаг ядра 1015; Рома, 2026-12-26, Telegram 4750, 4776: почта человека — своя ветка рядом с browser/ и tg/, внутри Telegram)
  ['app/[lang]/(protectedLayer)/mail/layout.tsx', 'замок ветки mail: архитектор и свой админ элемента (1015)'],
  ['app/[lang]/(protectedLayer)/mail/page.tsx', 'КОРЕНЬ ветки mail: «Почта за сегодня» — письма дня и чат о них (1015)'],
  ['app/[lang]/(protectedLayer)/mail/[...slug]/page.tsx', 'РЕБЁНОК ветки mail: подключение, темы, настройки, закрытые, режимы, причина (1015)'],
  ['app/[lang]/(protectedLayer)/mail/letters/[letter]/page.tsx', 'ЛЮБОЕ ПИСЬМО ветки mail: запись под одним шаблоном, текст спрашивает островок (1015; дерево, которое Рома видел в «Почте вашего узла»)'],
  // ветка «messenger-h2a» (шаг узла 459, владелец 2026-10-12: «H2H Messenger – H2A Messenger … только при входе архитектора»)
  ['app/[lang]/(protectedLayer)/messenger-h2a/layout.tsx', 'замок ветки messenger-h2a: только архитектор'],
  ['app/[lang]/(protectedLayer)/messenger-h2a/page.tsx', 'КОРЕНЬ ветки messenger-h2a: список бесед'],
  ['app/[lang]/(protectedLayer)/messenger-h2a/[...slug]/page.tsx', 'РЕБЁНОК ветки messenger-h2a: одна беседа, динамический маршрут'],
  // ветка «гостевая»
  ['app/[lang]/(guestLayer)/guest/layout.tsx', 'замок гостевой ветки: гостевой вход'],
  ['app/[lang]/(guestLayer)/guest/page.tsx', 'КОРЕНЬ гостевой ветки'],
  ['app/[lang]/(guestLayer)/guest/[slug]/page.tsx', 'РЕБЁНОК гостевой ветки'],
  // двери API — не страницы
  ['app/api/config-image/[slot]/route.ts', 'картинки настроек'],
  ['app/api/health/route.ts', 'жив ли элемент — для сторожа узла'],
  ['app/api/prototypes/[id]/shot/route.ts', 'снимок прототипа дизайна для превью в списке, только архитектору (узел, шаг 715; владелец 2026-11-10: «справа как раз поставь маленькое превью»)'],
  ['app/api/task-report/route.ts', 'отчёт о задаче для окна предпросмотра (узел, шаг 356-2)'],
  ['app/api/i18n/translate/route.ts', 'перевод строк'],
  ['app/api/auth/callback/route.ts', 'возврат из центра единого входа (328-3)'],
  ['app/api/auth/guest-leave/route.ts', 'гость удаляет свою запись и уходит (331-2)'],
  ['app/api/settings/platform/route.ts', 'архитектор закрывает индикатор ширины (333-4)'],
  ['app/api/core-origin/route.ts', 'адрес ядра своего узла (324-6)'],
  ['app/api/account-links/route.ts', 'общие пункты ящика «Личный кабинет» от ядра (862-12)'],
  ['app/api/agent-kit/[...path]/route.ts', 'this element\'s agent pages reach the core\'s agent machinery with the element\'s own key (node step 836-2)'],
  ['app/api/me/route.ts', 'кто вошёл'],
  ['app/api/media-proxy/[...path]/route.ts', 'медиа через узел'],
  ['app/api/media/[id]/file/route.ts', 'файл медиа'],
  ['app/api/media/icons/[setId]/file/[name]/route.ts', 'значки медиа'],
  ['app/api/media/upload/route.ts', 'загрузка медиа'],
  ['app/api/menu/[lang]/route.ts', 'меню проекта'],
  ['app/api/revalidate/route.ts', 'перерисовать страницы'],
  ['app/[lang]/(protectedLayer)/admin/api/settings/app/route.ts', 'дверь виджета widget-dynamic-site-settings: свои настройки элемента (324-8, 422 — дверь в своей ветке)'],
  ['app/[lang]/(protectedLayer)/admin/api/settings/platform/route.ts', 'дверь своих выключателей сайта: PLATFORM-CONFIG элемента при выключенной связи с CONFIG (579-2)'],
  ['app/[lang]/(protectedLayer)/admin/api/settings/design/route.ts', 'дверь своей мастерской оформления: DESIGN-CONFIG элемента при выключенной связи с «Дизайном» (579-1)'],
  ['app/[lang]/(protectedLayer)/admin/api/settings/brief/route.ts', 'бриф дизайна элемента — часть design паспорта (узел, шаг 706-4)'],
  ['app/[lang]/(protectedLayer)/tg/api/agent/route.ts', 'дверь островка Mini App: свой агент элемента и его окно контекста — ядро отвечает только о себе (узел, шаг 821)'],
  ['app/[lang]/(protectedLayer)/tg/api/context/route.ts', 'дверь «Перейти в чат» Mini App: раздел, из которого человек пришёл, для хука came-from ядра (узел, шаг 821)'],
  ['app/[lang]/(protectedLayer)/tg/api/search/route.ts', 'дверь поиска Mini App: вопрос человека своему агенту элемента, свой бот пишет «🔎 Ищу: …» (узел, шаг 841; владелец, Telegram 963)'],
  ['app/[lang]/(protectedLayer)/tg/api/quiz/route.ts', 'дверь «Квиз» Mini App: глубина и автоматизация продуктового квиза — два поля quiz.json, дерево не трогает (ядро, шаг 852-7; Рома, Telegram 1299)'],
  ['app/[lang]/(protectedLayer)/tg/api/items/route.ts', 'дверь «＋ Добавить» Mini App: человек дописывает пункт в items.json направления, без сборки (узел, шаг 826)'],
  ['app/[lang]/(protectedLayer)/tg/api/chat/route.ts', 'the Mini App\'s matter chat: a page of the conversation and the person\'s words into it, admin only (node step 968-A3)'],
  ['app/[lang]/(protectedLayer)/tg/api/chat/file/route.ts', 'a file of a matter\'s chat for the Mini App, only what the chat store holds, admin only (node step 968-A3)'],
  ['app/[lang]/(protectedLayer)/tg/api/transcribe/route.ts', 'the microphone of a matter\'s field: the person\'s recorded voice to the core\'s transcription with the node\'s key on this element\'s account, nothing kept, admin only (node step 968-B3; Roma, Telegram 1265)'],
  ['app/[lang]/(protectedLayer)/tg/api/artifact/route.ts', 'дверь картинок артефактов Mini App: только картинка, которую держит артефакт, только администратору элемента и архитектору (ядро, шаг 912-7; Рома, Telegram 3614)'],
  ['app/[lang]/(protectedLayer)/tg/api/level/route.ts', 'дверь дерева Проектов Mini App: уровень любой глубины (три цифры, страница по 10), файл с шагами, «＋ Добавить» папку или чат (ядро, шаг 912-2; Рома, Telegram 3614, 3630, 3635)'],
  ['app/[lang]/(protectedLayer)/tg/api/place/route.ts', 'дверь мест Mini App: точка человека из LocationManager, место шага, режим «где я был», место в чат через свой бот — только администратору элемента и архитектору (ядро, шаг 917; Рома, Telegram 4026, 4030, 4034, «В работу» 4043)'],
  ['app/[lang]/(protectedLayer)/tg/api/places/route.ts', 'дверь «Моих мест» Mini App: список мест человека, поиск на его карте улиц, что стоит под пальцем, новое место, правка и удаление только своим — только администратору элемента и архитектору (ядро, шаг 996-2; Рома, Telegram 3741–3746, 3826)'],
  ['app/[lang]/(protectedLayer)/tg/api/clock/route.ts', 'дверь часов человека этого элемента: миг сервера, чьи это часы, часы мира для списка, «Да, совпадает» — главный экран и «Настройки» спрашивают её; шаг ядра 1036-4 (Рома, 5894, 5896; план принят 5939)'],
  ['app/[lang]/(protectedLayer)/tg/api/day/route.ts', 'дверь дня Mini App: дела одного дня по минутам, без времени, дни с точкой в календаре, работа агентов в эту минуту; «Выполнено» строки дня — «План», «Дела», плитки главной и «Карта дня» читают день здесь одни и те же; только администратору элемента и архитектору, без модели (ядро, шаг 1006-2; Рома, 2026-12-23, Telegram 3955)'],
  ['app/[lang]/(protectedLayer)/tg/api/road/route.ts', 'дверь «Дороги» Mini App: как человек ездит, запас минут, откуда брать минуты — его собственный выбор, и одна дорога, посчитанная по нему; точки приходят в теле и нигде не остаются — только администратору элемента и архитектору (ядро, шаг 996-4; Рома, 22 декабря 2026)'],
  ['app/[lang]/(protectedLayer)/tg/api/start/route.ts', 'начало ссылки Mini App: t.me/<бот>?startapp=f_<дело> или p_<предложение> открывает именно это дело — только администратору элемента и архитектору (ядро, шаг 974-2; Рома, Telegram 1531)'],
  ['app/[lang]/(protectedLayer)/tg/api/ask/route.ts', 'дверь вопроса планировщика в Mini App: кнопка под его вопросом в чате — где, когда, пока не решил; одно нажатие (шаг ядра 1011-6, Рома 4105, 4110)'],
  ['app/[lang]/(protectedLayer)/tg/api/plan/route.ts', 'дверь чата дня в Mini App («План»): разговор планирования с живыми карточками дел, открытый вопрос с его кнопками, слова и нажатия человека — только администратору элемента и архитектору, модель здесь не ждут (шаг ядра 1011-11; Рома, 2026-12-24, Telegram 4252, 4270, 4285, 4293)'],
  ['app/[lang]/(protectedLayer)/tg/api/day-ask/route.ts', 'дверь вопроса дня в Mini App: дело поставлено на час, в который человек не успевает, — перенести на час, который подходит, оставить или вернуть; или день можно сделать проще (одна поездка вместо трёх, дело на время очереди) — принять всё разом, отказаться, вернуть; только администратору элемента и архитектору (ядро, шаг 1009; Рома, 2026-12-23, Telegram 4069: «переходи к полноценному завершению полного цикла планирования»)'],
  ['app/[lang]/(protectedLayer)/tg/api/next/route.ts', 'дверь следующего контакта дела в Mini App: «Другое время» переносит его минуту, «Не напоминать» делает дело тихим — только администратору элемента и архитектору (ядро, шаг 917-8; Рома, Telegram 4004, 4056)'],
  ['app/[lang]/(protectedLayer)/tg/api/choice/route.ts', 'дверь окна старта предложенного дела в Mini App: «В работу / Позже / Обсудить» рождают дело нажатием, «Удалить» отклоняет предложение — только администратору элемента и архитектору, нажатие только со своей страницы (ядро, шаг 972; Рома, Telegram 1437, 1478–1483)'],
  ['app/[lang]/(protectedLayer)/tg/api/maps/route.ts', 'the Mini App\'s «Карты»: the areas the person chose, a search with sizes, load and delete by their press only — asked of the node\'s maps engine with this element\'s own key; admin only (core step 996; Roma, Telegram 3675, 3703, 3722)'],
  ['app/[lang]/(protectedLayer)/tg/api/maps/picture/[...path]/route.ts', 'the pieces of a loaded area\'s street map for the phone, from the node\’s own maps engine, never from the internet; admin only (core step 996)'],
  ['app/[lang]/(protectedLayer)/tg/api/mail/route.ts', 'the Mini App\'s «Почта»: the mailbox this element writes from — its address, whether it works now, a one-time address of the core\'s secure form for its password (the password never comes here); admin only (core step 1011-7; Roma, Telegram 4167, 4337)'],
  ['app/[lang]/(protectedLayer)/tg/api/keys/route.ts', 'дверь «Ключи» Mini App: сторонние ключи, объявленные элементом, и одноразовый адрес защищённой формы ядра — значение ключа через неё не идёт, только администратору элемента и архитектору (ядро, шаг 927; Рома, Telegram 4483)'],
  ['app/[lang]/(protectedLayer)/tg/api/waits/route.ts', 'дверь «Ждут вас» Mini App: вопросы по делам без ответа и письма, на которые ждут ответа, — карточка главной и её лента читают одно и то же; только администратору элемента и архитектору, без модели (ядро, шаг 1015; Рома, 2026-12-26, Telegram 4776)'],
  ['app/[lang]/(protectedLayer)/browser/api/browser/route.ts', 'дверь ветки browser: состояние, журнал и нажатия человека — у соседа, который даёт browser-gate; нажатие подписывает ядро по запуску Telegram (1012-2)'],
  ['app/[lang]/(protectedLayer)/mail/api/mail/route.ts', 'дверь ветки mail: состояние ящика, письма дня, темы, закрытые, настройки — у соседа, который даёт mailbox; пароль вводится только в защищённой форме ядра (1015)'],
  ['app/[lang]/(protectedLayer)/mail/api/talk/route.ts', 'дверь ветки mail: чат почты дня — вопрос человека, ответ по письмам от соседа, оба хранит склад разговоров (1015)'],
  ['app/[lang]/(protectedLayer)/design/api/studio/route.ts', 'дверь мастерской дизайна: заходы до пяти навыков, библиотека по десять, прототипы по одному, утверждение — ядро своим ключом, только администратору элемента и архитектору (ядро, шаг 950-2)'],
  ['app/[lang]/(protectedLayer)/tg/api/build/route.ts', 'дверь GitHub и «Развёртывания» Mini App: состояние репозитория и сайта, отправить, забрать, подключить, выкатить, откатить — функции пульта через ядро, только администратору элемента и архитектору (ядро, шаг 929; Рома, Telegram 4517)'],
  ['app/[lang]/(protectedLayer)/tg/api/domain/route.ts', 'дверь «Домена» Mini App: адрес сайта, понятное имя, домен из списка узла — через ядро своим ключом (шаг ядра 951-4)'],
  ['app/api/settings/changed/route.ts', 'сигнал CONFIG и «Дизайна»'],
  ['app/api/settings/design/route.ts', 'дверь дизайна элемента'],
  // 712-1 (владелец 2026-11-09: «ядро всего лишь навсего представляет доступ к … настройкам которые сейчас существуют в элементе. То есть
  // это удалённый пульт управления»; план 712 утверждён: «go to code non stop to finish») — двери пульта ядра по ключу узла.
  ['app/api/settings/app/route.ts', 'пульт ядра: свои настройки сайта элемента (APP-CONFIG) и их объявление (712-1)'],
  ['app/api/settings/features/route.ts', 'пульт ядра: выключатели сайта элемента и их объявление (712-1)'],
  ['app/api/settings/brief/route.ts', 'пульт ядра: бриф дизайна элемента и его объявление (712-1)'],
  ['app/api/shell/[lang]/route.ts', 'шапка и подвал для служб узла'],
  ['app/api/users/[[...path]]/route.ts', 'люди этого приложения: список, истории, пакет — через службу входа /api/app-users (580)'],
  ['app/api/tg/open/route.ts', 'the Mini App\'s first stop: Telegram\'s launch data → the ticket (node step 832-6)'],
  ['app/api/tg/session/route.ts', 'Telegram\'s signed launch → this element\'s Telegram ticket (node step 832-6)'],
  ['app/api/chat/route.ts', 'a page of this element\'s conversation for the core\'s Pult, this element\'s own key only (node step 968-A3)'],
  ['app/api/chat/file/route.ts', 'a file of this element\'s conversation for the core\'s Pult, this element\'s own key only (node step 968-A3)'],
  ['app/api/tg-menu/route.ts', 'door tg-menu: the Mini App menu for the core\'s Working process (door:add, node step 548-16)'],
  ['app/api/pages/route.ts', 'door pages: list this element\'s pages and who may open each one (door:add, node step 548-16)'],
  ['app/api/reminder-done/route.ts', 'door reminder-done: Marks a matter reminder done, or says which reminders are settled (door:add, node step 548-16)'],
  ['app/api/hq/route.ts', 'door hq: The core finds a matter or proposes one in these Projects (door:add, node step 548-16)'],
  ['app/api/maps-ready/route.ts', 'door maps-ready: hear from the maps engine that an area is loaded (door:add, node step 548-16)'],
  ['app/api/job-done/route.ts', 'door job-done: hear from an instrument that the job it carried ended (door:add, node step 548-16)'],
  ['app/api/mail-word/route.ts', 'door mail-word: hears from the mail what is to be said to the person (door:add, node step 548-16)'],
])

const found = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (ROUTE_FILE.test(name)) found.push(relative(ROOT, p).split(sep).join('/'))
  }
}
walk(join(ROOT, 'app'))

const extra = found.filter((f) => !ALLOWED.has(f))
const pagesRouter = existsSync(join(ROOT, 'pages'))
if (extra.length || pagesRouter) {
  console.error('===ROUTES_FAILED=== файл маршрута вне закрытого списка:')
  for (const f of extra) console.error(`  ${f}`)
  if (pagesRouter) console.error('  pages/ — это Pages Router Next, папка запрещена')
  console.error('Новая страница = папка <ветка>/_pages/<slug>/ (meta.json + <язык>.json), а не page.tsx.')
  console.error('Навык: .claude/skills/build-skills/skills/use-page-tree. Новая ветка — решение человека: строка в ALLOWED этого файла, с причиной.')
  process.exit(1)
}
// ОБЯЗАТЕЛЬНЫЕ ПАПКИ ВЕТКИ (владелец 2026-10-07: «мы их совершенно забыли указать … проверь чтобы они существовали в проекте для
// всех маршрутов»): у каждого КОРНЯ ветки — `_components/`, `_libs/`, `_widgets/`, в каждой README.md о назначении её файлов.
// Корни берутся из этого же списка (строки «КОРЕНЬ»), второго списка веток нет.
const REQUIRED_FOLDERS = ['_components', '_libs', '_widgets']
const branchRoots = [...ALLOWED].filter(([, why]) => why.startsWith('КОРЕНЬ')).map(([f]) => f.slice(0, f.lastIndexOf('/')))
const noFolder = branchRoots.flatMap((b) => REQUIRED_FOLDERS.filter((d) => !existsSync(join(ROOT, b, d, 'README.md'))).map((d) => `${b}/${d}/README.md`))
if (noFolder.length) {
  console.error('===ROUTES_FAILED=== у ветки нет обязательной папки или её README.md:')
  for (const f of noFolder) console.error(`  ${f}`)
  console.error('Каждая ветка: _components/ (свои компоненты), _libs/ (своя логика), _widgets/ (свои виджеты) — см. `.claude/modes/build.md`, «Tree».')
  process.exit(1)
}
const missing = [...ALLOWED.keys()].filter((f) => !found.includes(f))
if (missing.length) console.warn(`[check-routes] в списке, но файла нет (строку убрать): ${missing.join(', ')}`)
console.log(`===ROUTES_OK=== файлов маршрутов ${found.length}, все в закрытом списке`)
