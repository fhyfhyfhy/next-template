---
paths:
  - "messages/**"
---

# Copy

How the text in `messages/` reads. [i18n.md](i18n.md) covers where it lives, how code reads it, and how it is translated, and `messages/terms.json` sets the wording of terms.

The source locale sets what a message says. Each translation says the same in its own language's conventions, as step 2 of [Writing text](i18n.md#writing-text) measures it.

## Voice

One person telling another what is on the screen and what they can do next: plain words, stated as fact, in the fewest words that leave nothing to guess.

- An action is a verb, with its object where the place doesn't make it obvious: `保存`, `创建订单`. The button that confirms a dialog repeats the verb of the dialog's title: `删除“{name}”？` is confirmed by `删除`.
- A failure names what failed, then what to do about it when there is something to do: `创建订单失败，请稍后重试`. A rejected input states the limit it broke: `名称最多 {max} 个字`.
- Let the facts carry the tone: leave out apologies and praise.
- In each locale, the messages already written set the register, such as how the user is addressed, how formal a request is, how titles and buttons are capitalized, and whether exclamation marks appear. A new message matches them, and messages of one kind, such as every empty state or every failure, are worded the same way.

## Closing punctuation

What a message does decides how it ends, in every locale:

| The message | Ends with | Such as |
| --- | --- | --- |
| Names something or states where things stand: a title, a label, a button, an option, a status label, an empty state, a placeholder, an accessible name | Nothing. A question mark closes a question, and `…` work in progress | `全部订单`, `还没有订单`, `删除“{name}”？`, `加载中…` |
| Helps with what is beside it, or answers something the user just did: help text under a field, a hint, a tooltip, a field error, a toast, an inline error or result | Nothing when it is one sentence. When it is several, each ends with its period | `导出的文件保留 7 天`, `创建订单失败，请稍后重试`, `Couldn't create the order. Please try again later.` |
| Explains in sentences: a description under a title, a notice | A period after every sentence | `订单删除后不能恢复。` |

An inline error or result appears only after the user acts; a notice is on the screen whether or not they did.

## Punctuation and spacing

In every locale:

- The ellipsis is the single character `…`: `加载中…`, `Loading…`.
- Quotes are the language's typographic pair, `“”` in Chinese and English. A name the user gave goes in them, so it reads as a name whatever it contains: `删除“{name}”？`, `Delete “{name}”?`
- The name of a product or technology keeps the spelling and capitals its owner gives it: `GitHub`, `iOS`.

In Chinese text:

- Punctuation is full-width: `，` `。` `；` `：` `？` `！` `、` `（）`. Punctuation inside a number or a Latin word stays as written: `1.5`, `10:30`, `Node.js`.
- One space separates Chinese from a Latin word or a number beside it, and from a placeholder that renders one: `导出为 CSV`, `最多上传 5 个文件`, `共 {total} 个订单`. A placeholder that renders Chinese text takes no space: `{status}的订单`. Full-width punctuation takes no space on either side: `订单已删除（{id}）`.

`messages/messages.test.ts` reports three periods in place of `…` and, in Chinese text, half-width punctuation beside a Chinese character, a missing space, and a space beside full-width punctuation. It takes every placeholder for a number or Latin text: list one that renders Chinese text in its `CHINESE_ARGUMENTS`. The rest of this file is yours to check.
