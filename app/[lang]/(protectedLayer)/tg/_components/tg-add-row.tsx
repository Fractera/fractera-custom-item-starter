// @local — the «＋ Добавить» row closing a card of this element's Telegram Mini App (node steps 826, 912-2): a group's items and any level
// of the Projects tree draw the same row, each opening its own window. Bound to the /tg branch's grouped lists (`tg-list.tsx`).

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Marks = { [key: `data-${string}`]: string }

export function TgAddRow({ label, divided, onClick, ...marks }: { label: string; divided: boolean; onClick: () => void } & Marks) {
  return (
    <Button
      className={cn(
        "relative h-14 w-full justify-start gap-3 rounded-none px-4 text-[length:var(--fs-body)] font-normal text-primary hover:bg-muted/60 active:bg-muted",
        divided && "before:pointer-events-none before:absolute before:top-0 before:right-0 before:left-16 before:h-px before:bg-border",
      )}
      data-block="tg-add-row"
      onClick={onClick}
      variant="ghost"
      {...marks}
    >
      <span className="flex size-9 items-center justify-center rounded-[10px] bg-primary/10" data-block="tg-add-row-tile">
        <Plus aria-hidden className="size-[18px]" />
      </span>
      {label}
    </Button>
  )
}
