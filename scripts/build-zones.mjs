// npm run build:zones — THE CLOCKS OF THE WORLD WITH THE NAMES OF THEIR PLACES (core step 1036-4) → lib/zones.json, read by lib/zones.mjs on the server.
// The names are written by hand: Node's own tables say «Испания» for Madrid and keep «Calcutta», «Kiev», «Godthab», names whose files a new Linux no longer has.
// The grouping is counted: two zones share a row when their walls agree on every day of the coming year, so the list a person scrolls holds sixty-one rows and not four hundred and eighteen.
//   NAMES  «Zone=Имя» · «>» the dative when the rule below would get it wrong («Часы идут по Афинам») · «<» the English name when it is not the zone's own last word
//   ON     the places one is ON and not IN («создано на Канарских островах»); the word itself is made from the dative: «Владивостоку» → «во Владивостоке»
//   ROWS   the cities of a row, Russian | English; a word with a slash is a zone, the first word of a row always is: choosing the row chooses it
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Names that were changed: a phone may still say the old one, the file keeps the new one. */
const OLD = { 'Africa/Asmera': 'Africa/Asmara', 'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'America/Catamarca': 'America/Argentina/Catamarca', 'America/Cordoba': 'America/Argentina/Cordoba', 'America/Jujuy': 'America/Argentina/Jujuy', 'America/Mendoza': 'America/Argentina/Mendoza', 'America/Coral_Harbour': 'America/Atikokan', 'America/Godthab': 'America/Nuuk', 'America/Indianapolis': 'America/Indiana/Indianapolis', 'America/Louisville': 'America/Kentucky/Louisville', 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Atlantic/Faeroe': 'Atlantic/Faroe', 'Europe/Kiev': 'Europe/Kyiv', 'Pacific/Truk': 'Pacific/Chuuk', 'Pacific/Ponape': 'Pacific/Pohnpei', 'Pacific/Enderbury': 'Pacific/Kanton' }

const NAMES = {
  Africa: 'Abidjan=Абиджан · Accra=Аккра · Addis_Ababa=Аддис-Абеба · Algiers=Алжир · Asmara=Асмэра · Bamako=Бамако · Bangui=Банги · Banjul=Банжул · Bissau=Бисау · Blantyre=Блантайр · Brazzaville=Браззавиль>Браззавилю · Bujumbura=Бужумбура · Cairo=Каир · Casablanca=Касабланка · Ceuta=Сеута · Conakry=Конакри · Dakar=Дакар · Dar_es_Salaam=Дар-эс-Салам · Djibouti=Джибути · Douala=Дуала · El_Aaiun=Эль-Аюн · Freetown=Фритаун · Gaborone=Габороне · Harare=Хараре · Johannesburg=Йоханнесбург · Juba=Джуба · Kampala=Кампала · Khartoum=Хартум · Kigali=Кигали · Kinshasa=Киншаса · Lagos=Лагос · Libreville=Либревиль>Либревилю · Lome=Ломе · Luanda=Луанда · Lubumbashi=Лубумбаши · Lusaka=Лусака · Malabo=Малабо · Maputo=Мапуту · Maseru=Масеру · Mbabane=Мбабане · Mogadishu=Могадишо · Monrovia=Монровия · Nairobi=Найроби · Ndjamena=Нджамена · Niamey=Ниамей · Nouakchott=Нуакшот · Ouagadougou=Уагадугу · Porto-Novo=Порто-Ново · Sao_Tome=Сан-Томе · Tripoli=Триполи · Tunis=Тунис · Windhoek=Виндхук',
  America: 'Adak=Адак · Anchorage=Анкоридж · Anguilla=Ангилья · Antigua=Антигуа>Антигуа · Araguaina=Арагуаина · Argentina/La_Rioja=Ла-Риоха · Argentina/Rio_Gallegos=Рио-Гальегос · Argentina/Salta=Сальта · Argentina/San_Juan=Сан-Хуан · Argentina/San_Luis=Сан-Луис · Argentina/Tucuman=Тукуман · Argentina/Ushuaia=Ушуая · Argentina/Buenos_Aires=Буэнос-Айрес · Argentina/Catamarca=Катамарка · Argentina/Cordoba=Кордова · Argentina/Jujuy=Жужуй · Argentina/Mendoza=Мендоса · Aruba=Аруба · Asuncion=Асунсьон · Bahia=Баия · Bahia_Banderas=Баия-де-Бандерас · Barbados=Барбадос · Belem=Белен · Belize=Белиз · Blanc-Sablon=Бланк-Саблон · Boa_Vista=Боа-Виста · Bogota=Богота · Boise=Бойсе · Cambridge_Bay=Кеймбридж-Бей · Campo_Grande=Кампу-Гранди · Cancun=Канкун · Caracas=Каракас · Cayenne=Кайенна · Cayman=Каймановы острова>Каймановым островам<Cayman Islands · Chicago=Чикаго · Chihuahua=Чиуауа>Чиуауа · Ciudad_Juarez=Сьюдад-Хуарес · Atikokan=Атикокан · Costa_Rica=Коста-Рика · Coyhaique=Койайке · Creston=Крестон · Cuiaba=Куяба · Curacao=Кюрасао · Danmarkshavn=Данмарксхавн · Dawson=Доусон · Dawson_Creek=Доусон-Крик · Denver=Денвер · Detroit=Детройт · Dominica=Доминика · Edmonton=Эдмонтон · Eirunepe=Эйрунепе · El_Salvador=Сальвадор · Fort_Nelson=Форт-Нельсон · Fortaleza=Форталеза · Glace_Bay=Глейс-Бей · Nuuk=Нуук · Goose_Bay=Гус-Бей · Grand_Turk=Гранд-Терк · Grenada=Гренада · Guadeloupe=Гваделупа · Guatemala=Гватемала · Guayaquil=Гуаякиль>Гуаякилю · Guyana=Гайана · Halifax=Галифакс · Havana=Гавана · Hermosillo=Эрмосильо · Indiana/Knox=Нокс · Indiana/Marengo=Маренго · Indiana/Petersburg=Питерсберг · Indiana/Tell_City=Телл-Сити · Indiana/Vevay=Вивей · Indiana/Vincennes=Винсеннес · Indiana/Winamac=Уинамак · Indiana/Indianapolis=Индианаполис · Inuvik=Инувик · Iqaluit=Икалуит · Jamaica=Ямайка · Juneau=Джуно · Kentucky/Monticello=Монтиселло · Kentucky/Louisville=Луисвилл · Kralendijk=Кралендейк · La_Paz=Ла-Пас · Lima=Лима · Los_Angeles=Лос-Анджелес · Lower_Princes=Синт-Мартен<Sint Maarten · Maceio=Масейо · Managua=Манагуа>Манагуа · Manaus=Манаус · Marigot=Мариго · Martinique=Мартиника · Matamoros=Матаморос · Mazatlan=Масатлан · Menominee=Меномини · Merida=Мерида · Metlakatla=Метлакатла · Mexico_City=Мехико · Miquelon=Сен-Пьер и Микелон>Сен-Пьеру и Микелону<St. Pierre and Miquelon · Moncton=Монктон · Monterrey=Монтеррей · Montevideo=Монтевидео · Montserrat=Монтсеррат · Nassau=Нассау · New_York=Нью-Йорк · Nome=Ном · Noronha=Фернанду-ди-Норонья<Fernando de Noronha · North_Dakota/Beulah=Бьюла · North_Dakota/Center=Сентер · North_Dakota/New_Salem=Нью-Сейлем · Ojinaga=Охинага · Panama=Панама · Paramaribo=Парамарибо · Phoenix=Финикс · Port-au-Prince=Порт-о-Пренс · Port_of_Spain=Порт-оф-Спейн · Porto_Velho=Порту-Велью · Puerto_Rico=Пуэрто-Рико · Punta_Arenas=Пунта-Аренас · Rankin_Inlet=Ранкин-Инлет · Recife=Ресифи · Regina=Реджайна · Resolute=Резольют · Rio_Branco=Риу-Бранку · Santarem=Сантарен · Santiago=Сантьяго · Santo_Domingo=Санто-Доминго · Sao_Paulo=Сан-Паулу · Scoresbysund=Скорсбисунн · Sitka=Ситка · St_Barthelemy=Сен-Бартелеми<St. Barthelemy · St_Johns=Сент-Джонс<St. John’s · St_Kitts=Сент-Китс и Невис>Сент-Китсу и Невису<St. Kitts · St_Lucia=Сент-Люсия<St. Lucia · St_Thomas=Сент-Томас<St. Thomas · St_Vincent=Сент-Винсент<St. Vincent · Swift_Current=Свифт-Керрент · Tegucigalpa=Тегусигальпа · Thule=Туле · Tijuana=Тихуана · Toronto=Торонто · Tortola=Тортола · Vancouver=Ванкувер · Whitehorse=Уайтхорс · Winnipeg=Виннипег · Yakutat=Якутат',
  Antarctica: 'Casey=Станция Кейси>станции Кейси<Casey Station · Davis=Станция Дейвис>станции Дейвис<Davis Station · DumontDUrville=Дюмон-д’Юрвиль>Дюмон-д’Юрвилю<Dumont d’Urville · Macquarie=Остров Маккуори>острову Маккуори<Macquarie Island · Mawson=Станция Моусон>станции Моусон<Mawson Station · McMurdo=Станция Мак-Мердо>станции Мак-Мердо<McMurdo Station · Palmer=Станция Палмер>станции Палмер<Palmer Station · Rothera=Станция Ротера>станции Ротера<Rothera Station · Syowa=Станция Сёва>станции Сёва<Syowa Station · Troll=Станция Тролль>станции Тролль<Troll Station · Vostok=Станция Восток>станции Восток<Vostok Station',
  Arctic: 'Longyearbyen=Лонгйир',
  Asia: 'Aden=Аден · Almaty=Алматы>Алматы · Amman=Амман · Anadyr=Анадырь>Анадырю · Aqtau=Актау · Aqtobe=Актобе · Ashgabat=Ашхабад · Atyrau=Атырау · Baghdad=Багдад · Bahrain=Бахрейн · Baku=Баку · Bangkok=Бангкок · Barnaul=Барнаул · Beirut=Бейрут · Bishkek=Бишкек · Brunei=Бруней · Kolkata=Индия<India · Chita=Чита · Colombo=Коломбо · Damascus=Дамаск · Dhaka=Дакка · Dili=Дили · Dubai=Дубай · Dushanbe=Душанбе · Famagusta=Фамагуста · Gaza=Газа · Hebron=Хеврон · Hong_Kong=Гонконг · Hovd=Ховд · Irkutsk=Иркутск · Jakarta=Джакарта · Jayapura=Джаяпура · Jerusalem=Иерусалим · Kabul=Кабул · Kamchatka=Камчатка · Karachi=Карачи · Kathmandu=Катманду · Khandyga=Хандыга · Krasnoyarsk=Красноярск · Kuala_Lumpur=Куала-Лумпур · Kuching=Кучинг · Kuwait=Кувейт · Macau=Макао · Magadan=Магадан · Makassar=Макасар · Manila=Манила · Muscat=Маскат · Nicosia=Никосия · Novokuznetsk=Новокузнецк · Novosibirsk=Новосибирск · Omsk=Омск · Oral=Уральск · Phnom_Penh=Пномпень>Пномпеню · Pontianak=Понтианак · Pyongyang=Пхеньян · Qatar=Катар · Qostanay=Костанай · Qyzylorda=Кызылорда · Yangon=Янгон · Riyadh=Эр-Рияд · Ho_Chi_Minh=Хошимин<Ho Chi Minh City · Sakhalin=Сахалин · Samarkand=Самарканд · Seoul=Сеул · Shanghai=Шанхай · Singapore=Сингапур · Srednekolymsk=Среднеколымск · Taipei=Тайбэй · Tashkent=Ташкент · Tbilisi=Тбилиси · Tehran=Тегеран · Thimphu=Тхимпху · Tokyo=Токио · Tomsk=Томск · Ulaanbaatar=Улан-Батор · Urumqi=Урумчи · Ust-Nera=Усть-Нера · Vientiane=Вьентьян · Vladivostok=Владивосток · Yakutsk=Якутск · Yekaterinburg=Екатеринбург · Yerevan=Ереван',
  Atlantic: 'Azores=Азорские острова>Азорским островам · Bermuda=Бермуды>Бермудам · Canary=Канарские острова>Канарским островам<Canary Islands · Cape_Verde=Кабо-Верде · Faroe=Фарерские острова>Фарерским островам<Faroe Islands · Madeira=Мадейра · Reykjavik=Рейкьявик · South_Georgia=Южная Георгия>Южной Георгии · St_Helena=Остров Святой Елены>острову Святой Елены<St. Helena · Stanley=Порт-Стэнли',
  Australia: 'Adelaide=Аделаида · Brisbane=Брисбен · Broken_Hill=Брокен-Хилл · Darwin=Дарвин · Eucla=Юкла · Hobart=Хобарт · Lindeman=Остров Линдеман>острову Линдеман<Lindeman Island · Lord_Howe=Остров Лорд-Хау>острову Лорд-Хау<Lord Howe Island · Melbourne=Мельбурн · Perth=Перт · Sydney=Сидней',
  Europe: 'Amsterdam=Амстердам · Andorra=Андорра · Astrakhan=Астрахань>Астрахани · Athens=Афины>Афинам · Belgrade=Белград · Berlin=Берлин · Bratislava=Братислава · Brussels=Брюссель>Брюсселю · Bucharest=Бухарест · Budapest=Будапешт · Busingen=Бюзинген · Chisinau=Кишинёв · Copenhagen=Копенгаген · Dublin=Дублин · Gibraltar=Гибралтар · Guernsey=Гернси · Helsinki=Хельсинки · Isle_of_Man=Остров Мэн>острову Мэн · Istanbul=Стамбул · Jersey=Джерси · Kaliningrad=Калининград · Kyiv=Киев · Kirov=Киров · Lisbon=Лиссабон · Ljubljana=Любляна · London=Лондон · Luxembourg=Люксембург · Madrid=Мадрид · Malta=Мальта · Mariehamn=Мариехамн · Minsk=Минск · Monaco=Монако · Moscow=Москва · Oslo=Осло · Paris=Париж · Podgorica=Подгорица · Prague=Прага · Riga=Рига · Rome=Рим · Samara=Самара · San_Marino=Сан-Марино · Sarajevo=Сараево · Saratov=Саратов · Simferopol=Симферополь>Симферополю · Skopje=Скопье · Sofia=София · Stockholm=Стокгольм · Tallinn=Таллин · Tirane=Тирана<Tirana · Ulyanovsk=Ульяновск · Vaduz=Вадуц · Vatican=Ватикан · Vienna=Вена · Vilnius=Вильнюс · Volgograd=Волгоград · Warsaw=Варшава · Zagreb=Загреб · Zurich=Цюрих',
  Indian: 'Antananarivo=Антананариву · Chagos=Архипелаг Чагос>архипелагу Чагос<Chagos Islands · Christmas=Остров Рождества>острову Рождества<Christmas Island · Cocos=Кокосовые острова>Кокосовым островам<Cocos Islands · Comoro=Коморы>Коморам<Comoros · Kerguelen=Кергелен · Mahe=Сейшелы>Сейшелам<Seychelles · Maldives=Мальдивы>Мальдивам · Mauritius=Маврикий · Mayotte=Майотта · Reunion=Реюньон',
  Pacific: 'Apia=Самоа>Самоа<Samoa · Auckland=Окленд · Bougainville=Бугенвиль>Бугенвилю · Chatham=Острова Чатем>островам Чатем<Chatham Islands · Easter=Остров Пасхи>острову Пасхи<Easter Island · Efate=Вануату<Vanuatu · Kanton=Острова Феникс>островам Феникс<Phoenix Islands · Fakaofo=Токелау<Tokelau · Fiji=Фиджи · Funafuti=Фунафути · Galapagos=Галапагосы>Галапагосам · Gambier=Острова Гамбье>островам Гамбье<Gambier Islands · Guadalcanal=Гуадалканал · Guam=Гуам · Honolulu=Гонолулу · Kiritimati=Киритимати · Kosrae=Косраэ · Kwajalein=Кваджалейн · Majuro=Маджуро · Marquesas=Маркизские острова>Маркизским островам<Marquesas Islands · Midway=Мидуэй · Nauru=Науру · Niue=Ниуэ · Norfolk=Остров Норфолк>острову Норфолк<Norfolk Island · Noumea=Нумеа>Нумеа · Pago_Pago=Паго-Паго · Palau=Палау · Pitcairn=Питкэрн · Pohnpei=Понпеи · Port_Moresby=Порт-Морсби · Rarotonga=Раротонга · Saipan=Сайпан · Tahiti=Таити · Tarawa=Тарава · Tongatapu=Тонга<Tonga · Chuuk=Чуук · Wake=Остров Уэйк>острову Уэйк<Wake Island · Wallis=Уоллис',
}

const ROWS = `
Pacific/Pago_Pago, Pacific/Midway
Pacific/Honolulu, Pacific/Tahiti
America/Adak
Pacific/Marquesas
America/Anchorage, America/Juneau
Pacific/Gambier
America/Los_Angeles, America/Vancouver
Pacific/Pitcairn
America/Denver, Калгари | America/Denver, Calgary
America/Phoenix, America/Mazatlan
America/Mexico_City, America/Guatemala
America/Chicago, Даллас | America/Chicago, Dallas
America/Bogota, America/Lima, America/Panama
America/New_York, America/Toronto
Pacific/Easter
America/Caracas, America/La_Paz, America/Manaus
America/Halifax, Atlantic/Bermuda
America/St_Johns
America/Sao_Paulo, America/Argentina/Buenos_Aires
America/Miquelon
America/Santiago
America/Noronha
America/Nuuk
Atlantic/Cape_Verde
Atlantic/Azores
Africa/Dakar, Africa/Accra, Atlantic/Reykjavik
Antarctica/Troll
Europe/London, Europe/Lisbon, Канары | Europe/London, Europe/Lisbon, Atlantic/Canary
Africa/Lagos, Africa/Algiers, Africa/Kinshasa
Africa/Casablanca
Europe/Madrid, Europe/Paris, Europe/Berlin
Europe/Kaliningrad, Africa/Johannesburg | Africa/Johannesburg, Europe/Kaliningrad
Africa/Cairo
Asia/Jerusalem, Тель-Авив | Asia/Jerusalem, Tel Aviv
Asia/Gaza, Asia/Hebron
Europe/Kyiv, Europe/Riga, Europe/Athens | Europe/Athens, Europe/Kyiv, Europe/Helsinki
Europe/Moscow, Europe/Minsk, Europe/Istanbul | Europe/Istanbul, Africa/Nairobi, Europe/Moscow
Asia/Tehran
Asia/Dubai, Asia/Baku, Europe/Samara | Asia/Dubai, Asia/Baku, Asia/Tbilisi
Asia/Kabul
Asia/Yekaterinburg, Asia/Tashkent, Asia/Almaty | Asia/Karachi, Asia/Tashkent, Asia/Almaty
Asia/Kolkata, Шри-Ланка | Asia/Kolkata, Sri Lanka
Asia/Kathmandu
Asia/Omsk, Asia/Bishkek, Asia/Dhaka | Asia/Dhaka, Asia/Bishkek, Asia/Omsk
Asia/Yangon
Asia/Novosibirsk, Asia/Krasnoyarsk, Asia/Bangkok | Asia/Bangkok, Asia/Jakarta, Hanoi
Asia/Irkutsk, Пекин, Asia/Singapore | Asia/Singapore, Beijing, Australia/Perth
Australia/Eucla
Asia/Tokyo, Asia/Seoul, Asia/Chita | Asia/Tokyo, Asia/Seoul
Australia/Darwin
Asia/Vladivostok, Australia/Brisbane | Australia/Brisbane, Asia/Vladivostok
Australia/Adelaide
Asia/Magadan, Asia/Sakhalin, Pacific/Noumea | Pacific/Noumea, Asia/Magadan
Australia/Sydney, Australia/Melbourne
Australia/Lord_Howe
Asia/Kamchatka, Pacific/Fiji | Pacific/Fiji, Asia/Kamchatka
Pacific/Norfolk
Pacific/Tongatapu, Pacific/Apia
Pacific/Auckland, Веллингтон | Pacific/Auckland, Wellington
Pacific/Chatham
Pacific/Kiritimati`

/** «Мадрид» → «Мадриду», «Москва» → «Москве», «София» → «Софии», «Токио» stays. */
function dative(name) {
  if (/ия$/.test(name)) return name.replace(/я$/, 'и')
  if (/[ая]$/.test(name)) return name.replace(/[ая]$/, 'е')
  if (/й$/.test(name)) return name.replace(/й$/, 'ю')
  return /[бвгджзклмнпрстфхцчшщ]$/.test(name) ? `${name}у` : name
}

const ON = new Set(`America/Adak America/Anguilla America/Antigua America/Aruba America/Barbados America/Cayman America/Curacao America/Dominica America/Grand_Turk America/Grenada America/Guadeloupe America/Jamaica America/Lower_Princes
America/Martinique America/Miquelon America/Montserrat America/Noronha America/St_Barthelemy America/St_Kitts America/St_Lucia America/St_Thomas America/St_Vincent America/Tortola Asia/Kamchatka Asia/Sakhalin Atlantic/Azores Atlantic/Bermuda
Atlantic/Canary Atlantic/Faroe Atlantic/Madeira Atlantic/South_Georgia Atlantic/St_Helena Australia/Lindeman Australia/Lord_Howe Europe/Guernsey Europe/Isle_of_Man Europe/Jersey Europe/Malta`.split(/\s+/))
/** Whole areas of islands and stations, but for the cities in them. */
const CITIES = new Set(['Indian/Antananarivo', 'Pacific/Auckland', 'Pacific/Honolulu', 'Pacific/Noumea', 'Pacific/Pago_Pago', 'Pacific/Port_Moresby'])
const isOn = (zone) => ON.has(zone) || (/^(Antarctica|Indian|Pacific)\//.test(zone) && !CITIES.has(zone))
/** Where it was: «в Мадриде», «во Владивостоке», «на Канарских островах», «на острове Пасхи», «на Сен-Пьере и Микелоне». A name that is the same in the dative is the same here («в Токио», «в Мапуту»). */
function where(zone, ru, by) {
  const one = (w) => w.replace(/ию$/, 'ии').replace(/([иы])м$/, '$1х').replace(/([ая])м$/, '$1х').replace(/[ую]$/, 'е')
  const words = by.split(' '), text = by === ru ? by : words.map((w, i) => (i === 0 || words[i - 1] === 'и' || w === 'островам' ? one(w) : w)).join(' ')
  return `${isOn(zone) ? 'на' : /^[ВФ][бвгджзклмнпрстфхцчшщь]/.test(text) ? 'во' : 'в'} ${text}`
}

const names = {}
for (const [area, list] of Object.entries(NAMES)) for (const entry of list.split(' · ')) {
  const [, zone, ru, by, en] = /^([^=]+)=([^><]+)(?:>([^<]+))?(?:<(.+))?$/.exec(entry)
  names[`${area}/${zone}`] = [ru, by ?? dative(ru), en ?? zone.split('/').at(-1).replaceAll('_', ' '), where(`${area}/${zone}`, ru, by ?? dative(ru))]
}
names.UTC = ['Гринвич', 'Гринвичу', 'UTC', 'в Гринвиче']

const from = Date.now() - (Date.now() % 86_400_000) + 43_200_000 // noon of Greenwich: of the days the clocks change only the day counts, not the hour of the night
/** The year of a zone's wall as a string of its shifts. */
function yearOf(zone) {
  const clock = new Intl.DateTimeFormat('en-CA', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  let line = ''
  for (let i = 0; i < 366; i++) {
    const ms = from + i * 86_400_000, p = Object.fromEntries(clock.formatToParts(ms).map((x) => [x.type, x.value]))
    line += `${(Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - ms) / 60_000},`
  }
  return line
}
const years = new Map()
for (const known of Intl.supportedValuesOf('timeZone')) { const zone = OLD[known] ?? known, year = yearOf(known); years.set(year, [...(years.get(year) ?? []), zone]) }

const wrong = []
for (const group of years.values()) for (const zone of group) if (!names[zone]) wrong.push(`no name for ${zone}`)
const rows = ROWS.trim().split('\n').map((line) => {
  const [ru, en = ru] = line.split(' | ').map((side) => side.split(', ').map((w) => w.trim()))
  const label = (list, at) => [list[0], list.map((w) => (w.includes('/') ? names[w]?.[at] ?? wrong.push(`${line}: no name for ${w}`) : w)).join(', ')]
  const group = [...years.values()].find((g) => g.includes(ru[0]))
  if (!group) wrong.push(`${line}: this Node knows no ${ru[0]}`)
  for (const w of [...ru, ...en]) if (w.includes('/') && !group?.includes(w)) wrong.push(`${line}: the clock of ${w} is another one`)
  return { ru: label(ru, 0), en: label(en, 2), of: group ?? [] }
})
for (const group of years.values()) if (rows.filter((r) => r.of === group).length !== 1) wrong.push(`a clock with ${rows.filter((r) => r.of === group).length} rows: ${group.slice(0, 4).join(' ')}`)
if (wrong.length) { console.log(`===ZONES_FAIL===\n${wrong.join('\n')}`); process.exit(1) }

const file = fileURLToPath(new URL('../lib/zones.json', import.meta.url))
const line = ([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`
writeFileSync(file, `{
  "made": "npm run build:zones (scripts/build-zones.mjs): the names by hand, the rows by the tables of Node ${process.versions.tz}",
  "old": {\n${Object.entries(OLD).map(line).join(',\n')}\n  },
  "names": {\n${Object.entries(names).sort(([a], [b]) => (a < b ? -1 : 1)).map(line).join(',\n')}\n  },
  "rows": [\n${rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]
}\n`)
console.log(`===ZONES=== ${rows.length} clocks, ${Object.keys(names).length} names`)
