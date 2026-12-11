// Words of the design artifact (core step 950-5). `en` is the base, `ru` the translation (two languages, as every tool). An artifact tool
// takes only the contract's props ({ artifact, lang, mediaUrl, className }) — the screen that draws it is generic — so the tool picks its
// words by `lang` itself; two short dictionaries ride in the bundle.

export type DesignUi = {
  phone: string
  computer: string
  frame: string
  noPrototype: string
  packageTitle: string
  packageHint: string
}

const UI: Record<"en" | "ru", DesignUi> = {
  en: {
    phone: "Phone",
    computer: "Computer",
    frame: "The live prototype",
    noPrototype: "This design has no live prototype yet — only its rules and pictures.",
    packageTitle: "The package for other tools",
    packageHint: "Take these files to Figma, Canva or any builder: the page, its tokens and the rules of the look.",
  },
  ru: {
    phone: "Телефон",
    computer: "Компьютер",
    frame: "Живой прототип",
    noPrototype: "У этого дизайна пока нет живого прототипа — только правила и картинки.",
    packageTitle: "Пакет для других инструментов",
    packageHint: "Эти файлы берут в Figma, Canva или любой конструктор: страница, её токены и правила облика.",
  },
}

export const designUi = (lang: string): DesignUi => (lang === "ru" ? UI.ru : UI.en)
