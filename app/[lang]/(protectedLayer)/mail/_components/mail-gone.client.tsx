"use client"
// @local — the branch «mail» with nothing to show (core step 1015): the node has no such element, or it does not answer this minute. Two different things, said differently.
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import type { MailWords } from "../_libs/words.i18n"

export function MailGone({ absent, words: w, onAgain }: { absent: boolean; words: MailWords; onAgain: () => void }) {
  return (
    <div className="px-3 pt-10" data-block="mail-gone" data-gone={absent ? "absent" : "silent"} role="alert">
      {absent ? <EmptyState data-block="mlgn1" hint={w.absent.text} title={w.absent.title} /> : <EmptyState action={<Button className="mt-2 h-11" onClick={onAgain} type="button" variant="secondary">{w.again}</Button>} data-block="mlgn2" title={w.silent} />}
    </div>
  )
}
