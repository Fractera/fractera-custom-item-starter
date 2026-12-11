// The element's apps by kind — Telegram, Android, iOS (core step 951; Roma, Telegram 589: «один пользователь может создать несколько Telegram
// приложений один для интернет-магазина другой для бронирования»; 602: «до тех пор пока нет ни одного приложения это инструментария остаются
// внутри вкладки настроек как только появляются они переезжают туда где находятся сейчас»).
// Pure: the Mini App's home, its drawer and «Настройки» ask the same two functions, so a kind is never in two places at once.

/** The kinds, in the order the screens show them; each has its screen `tg/apps-<kind>`. */
export const APP_KINDS = ['telegram', 'android', 'ios']

/** Where a kind stands: «home» (and the drawer, under the site) once it has an app; «settings» until then — a strange kind never leaves settings. */
export function placeOf(kind, apps) {
  if (!APP_KINDS.includes(kind)) return 'settings'
  return (apps ?? []).some((a) => a && a.kind === kind) ? 'home' : 'settings'
}

/** The element's apps of one kind. None can be made yet — «Добавить» opens the window «Скоро»; the step that builds an app's own
 *  «Строительство» fills this list from the element's data, and `placeOf` moves its kind home by itself. */
export function appsOf(kind, apps = []) {
  return apps.filter((a) => a && a.kind === kind)
}

/** Every app of this element. None can be made yet; the step that builds their «Строительство» reads them from the element's own data here. */
export function elementApps() {
  return []
}
