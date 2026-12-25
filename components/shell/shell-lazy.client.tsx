"use client"
// @local — the living parts of the site's header, footer and drawers, by the same names, each loading its code only where it is drawn (core step
// 1013-5). ✗ 25 Dec 2026: named straight in the root layout, their menus, lists and hints (about 40 KB packed) came to every screen of the
// Mini App, which draws none of them. The server still draws them on a page of the site, so its markup is whole without scripts.
import dynamic from "next/dynamic"

export const DesktopNav = dynamic(() => import("./shell-menu.client").then((m) => m.DesktopNav))
export const MobileMenu = dynamic(() => import("./shell-menu.client").then((m) => m.MobileMenu))
export const AccountButton = dynamic(() => import("./shell-account.client").then((m) => m.AccountButton))
export const AppWidthToggle = dynamic(() => import("./shell-toggles.client").then((m) => m.AppWidthToggle))
export const FooterSocialDropdown = dynamic(() => import("./shell-toggles.client").then((m) => m.FooterSocialDropdown))
export const LanguageSwitcher = dynamic(() => import("./language-switcher.client").then((m) => m.LanguageSwitcher))
export const DrawerPanel = dynamic(() => import("@/components/menu/drawer/drawer-panel.client").then((m) => m.DrawerPanel))
