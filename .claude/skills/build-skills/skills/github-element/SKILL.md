---
name: github-element
description: >
  Builder skill. Saving this element's work to its own GitHub repository — when, with which command, what the answers mean. Load
  it when a task from Telegram is finished, when the person says «push», «send to GitHub», «save it», «is it on GitHub», «the
  repository», and when a push fails.
---

<!-- PROOF · NOT PROVEN yet: written, never checked by a live run (rules: development-docs/README.md, «Proof marks») -->

# github-element

> Informational, not binding: know a better way for the case in front of you — do it your way and say so.

**Process: build** — this skill changes the element as a thing: code, commit, rebuild; confirm with the three lines of `.claude/modes/build.md` («Confirm the request first»).

## What the repository is

This element has its own repository (its GitHub page in the core shows which). It is the copy of the work that survives this
computer: a new node is restored by cloning the person's repositories. A commit not sent exists only here.

## When you send

| The task came | Send |
|---|---|
| through Telegram | **at once**, after the commit — the person is not at the computer to press a button |
| typed in this terminal | **only when the person asks** («send», «push», «save to GitHub») — commit as usual |
| a test or a check the person called that | never — they said so |

## How

```
npm run github:self
```

From your own folder (core step 861-6): the core's door with your own key, your repository only — no boundary question. A template
without that command uses the line of the GitHub rule in your launch prompt. The core commits any rest and pushes with the key —
never `git push` yourself, and never a token in a command. Tell the person the line it printed. When the person must act (connect a
key, press a button), never ask them to type a command with «!» — put a window: `npm run ask-person -- "<what to do>" --copy
"<the command>"` (Roma 2026-11-27: «вводить команды руками это не то что нам нужно»).

| Line | Tell the person |
|---|---|
| `===GITHUB_PUSH_OK===` | sent — and how many commits went (everything not sent before goes too) |
| `not-connected` | no repository or key yet — they add the key on the node's GitHub page, then «Create and upload» on this element |
| `no-write` · `needs-workflow` · `auth-failed` | the key cannot do it — a classic token with `repo` and `workflow` (this element carries `.github/workflows`) |
| `rejected` | the repository has other history — ask them what to keep; never force |
| `temporary-address` | the core refused through its temporary address — run it on the node's machine |

## What only the person does

Give the key, create the repository («Create and upload»), import or rename it. You point them to the element's GitHub page — you
never handle a token and never change the remote.

## A new release of your template — the merge is yours

You were born from a template and your folder has its own history: the button «Update» is for the elements Fractera preinstalled, not
for you, and the core never writes into your code (core step 859). When a release comes, the core sends «Build process: take the …
template's pinned release … into your folder», with the way inside it: a path you never changed — the template's file; a path you
changed — merged by you, your own lines kept; a generated map (`lib/parts/PARTS.json`) — built again, never merged by hand. Then the
whole prebuild, one commit, `npm run reply-core`; no deploy. The message has not come — ask (`npm run ask-core`), never wait for a button.

## How you know it worked

`===GITHUB_PUSH_OK===`, and the element's GitHub page shows the last commit as sent.
