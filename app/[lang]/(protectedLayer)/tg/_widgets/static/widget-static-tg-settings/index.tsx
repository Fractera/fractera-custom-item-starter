// @local — «Настройки» of this element's Telegram Mini App (node step 821; the owner, Telegram 412: «собственная инструкция элемента,
// о владельце, о проекте, навыки, подписки с датами окончания, MCP коннекторы»): read views of what the element already has in its
// folder. Editing waits for the owner's next file; until then every part changes by words to the agent.
// 951 (Roma, Telegram 602): «Приложения» — a kind of apps with no app lives here and moves home with its first (`lib/tg-apps.mjs`);
// «Гаджеты» — «единственное что в них будет это возможность их настроить»: each row opens the window «Скоро» with Roma's words.

import { PersonClockCard } from "@/_tools/tool-person-clock/client/clock-card.client"
import { tgClockUi } from "../../../_components/tg-clock.i18n"
import { TgHead } from "../../../_components/tg-head.client"
import { TgMailSetting } from "../../../_components/tg-mail-row.client"
import { mailRowUi } from "../../../_components/tg-mail-row.i18n"
import { TgBrowserRow } from "./browser-row.client"
import { TgSoon } from "../../../_components/tg-soon.client"
import { tgSoonUi } from "../../../_components/tg-soon.i18n"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgGroup, TgNote, TgRows } from "@/components/tg/tg-list"
import { earlyStart } from "@/lib/early-door.mjs"
import { APP_KINDS, elementApps, placeOf } from "@/lib/tg-apps.mjs"
import { elementFacts, settingsFilled } from "../../../_libs/element-facts"
import { fill, plural } from "../../../_libs/words"
import { TgMapsRow } from "./maps-row.client"
import { settingsUi } from "./ui.i18n"

/** 951: the same tiles as home and the drawer; the gadgets in Roma's order. */
const KIND_ICON: Record<string, string> = { telegram: "send", android: "smartphone", ios: "apple" }
const GADGETS: [string, string][] = [["glasses", "glasses"], ["headphones", "headphones"], ["phone", "smartphone"]]

export function Widget({ lang }: { lang: string }) {
  const ui = settingsUi(lang)
  const f = elementFacts()
  const apps = elementApps()
  const kinds = APP_KINDS.filter((k) => placeOf(k, apps) === "settings")
  const subs = f.subscriptions.length
    ? f.subscriptions.map((s) => (s.until ? `${s.name} ${fill(ui.until, { date: s.until })}` : s.name)).join(", ")
    : f.example ? fill(ui.example, { names: f.example }) : ui.noSubscriptions
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-settings" data-app-column="">
      <script dangerouslySetInnerHTML={{ __html: earlyStart([{ url: `/${lang}/tg/api/clock` }]) }} />
      <TgHead line={fill(ui.line, { n: settingsFilled(f) })} title={ui.title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-settings-body">
        <TgGroup>
          <TgRows
            rows={[
              { icon: "scroll-text", title: ui.instruction, hint: f.instruction ?? ui.instructionEmpty },
              { icon: "user-round", title: ui.owner, hint: ui.ownerHint, soon: ui.soon },
              { icon: "briefcase", title: ui.project, hint: f.project ?? ui.empty },
              { icon: "sparkles", title: ui.skills, hint: plural(ui.skillsN, f.skills, lang) },
              { icon: "credit-card", title: ui.subscriptions, hint: subs },
              { icon: "plug", title: ui.mcp, hint: f.mcp.length ? f.mcp.join(", ") : ui.noMcp },
              { icon: "key-round", title: ui.keys, hint: ui.keysHint, href: `/${lang}/tg/keys` },
            ]}
          />
          {/* 1015: the person's mail — connected or not, and does it work */}
          <TgMailSetting lang={lang} ui={mailRowUi(lang)} />
          {/* 4793: the browser's screens have a door of their own here, whatever stands on the home */}
          <TgBrowserRow lang={lang} ui={ui.browser} />
          <TgMapsRow lang={lang} ui={ui.maps} />
        </TgGroup>
        {kinds.length ? (
          <TgGroup title={ui.apps}>
            <TgRows rows={kinds.map((k) => ({ icon: KIND_ICON[k], title: ui.kinds[k], hint: ui.noApps, href: `/${lang}/tg/apps-${k}` }))} />
          </TgGroup>
        ) : null}
        <TgGroup title={ui.gadgets}>
          <TgRows rows={GADGETS.map(([id, icon]) => ({ icon, title: ui.gadgetRows[id], hint: ui.gadgetHint, href: `/${lang}/tg/settings?soon=${id}` }))} />
        </TgGroup>
        {/* 1036-5 (Roma, 2026-12-29, Telegram 5900; the screens 5–7 agreed in 5939): the person's clock, always here */}
        <TgGroup title={ui.clock}><PersonClockCard door={`/${lang}/tg/api/clock`} lang={lang} ui={tgClockUi(lang)} /></TgGroup>
        <TgNote>{ui.how}</TgNote>
      </div>
      <TgSoon dialogUi={appDialogUi(lang)} ui={tgSoonUi(lang)} />
    </div>
  )
}
