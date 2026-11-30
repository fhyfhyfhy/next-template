---
paths:
  - "messages/**"
---

# Copy

How the text in `messages/` reads. [i18n.md](i18n.md) covers where it lives, how code reads it, and how it is translated, and `messages/terms.json` fixes the wording of terms.

The source locale sets what a message says. Each translation says the same in its own language's conventions, as step 2 of [Writing text](i18n.md#writing-text) measures it.

## Voice

One person telling another what is on the screen and what they can do next: plain words, stated as fact, in the fewest words that leave nothing to guess. This is the template's voice. A project with a voice of its own describes it in a rule file of its own, which takes precedence over this section.

- Call the user `你`, "you" in English, and only where the sentence needs someone: `写下你的评论`, `还没有收藏`.
- An action is a verb, with its object where the place doesn't make it obvious: `保存`, `创建任务`, `下载模型`. The button that confirms a dialog repeats the verb of the dialog's title: `删除“{name}”？` is confirmed by `删除`.
- A failure names what failed in the user's words, then what to do about it when there is something to do: `创建任务失败，请稍后重试`, `图片没能设为封面，请重新选择`. A rejected input states the limit it broke: `名称最多 {max} 个字`, `名称已被其他任务占用`.
- Feedback that asks the user to do something opens the request with `请`: `请输入名称`, `请稍后重试`. A label, a button, or a placeholder states the action bare: `写下你的评论`, `按名称或 prompt 搜索`.
- Work in progress is the action, closed with `…`: `加载中…`, `等待日志…`. Nothing to show yet is `还没有…`, and nothing that matches is `没有…`: `还没有评论`, `没有符合条件的任务`.
- Let the facts carry the tone: leave out apologies, praise, and exclamation marks.

## Closing punctuation

What a message does decides how it ends, in every locale:

| The message | Ends with | Such as |
| --- | --- | --- |
| Names something or states where things stand: a title, a label, a button, an option, a status, an empty state, a placeholder, an accessible name | Nothing. `？` closes a question, and `…` work in progress | `全部任务`, `还没有评论`, `删除“{name}”？`, `加载中…` |
| Answers something the user did: a field error, a toast, an inline error or status | Nothing when it is one sentence. When it is several, as English failures often are, each ends with its period | `创建任务失败，请稍后重试`, `Couldn't create the task. Please try again later.` |
| Explains in sentences: a description under a title, a notice | A period after every sentence | `任务和它的评论都会被删除，不能恢复。` |

## Chinese text

- Punctuation is full-width: `，` `。` `；` `：` `？` `（）`, and `“”` for quotes. A name the user gave goes in `“”`, so it reads as a name whatever it contains: `删除“{name}”？`.
- One space separates Chinese from a Latin word, a number, or a placeholder beside it: `请输入 prompt`, `提交 prompt 生成 3D 模型`, `共 {total} 个任务`, `图片不能超过 {max} MB`. Full-width punctuation takes no space on either side: `任务已被删除（{id}）`, `{title}：代码`.
- A Latin word keeps the spelling and capitals its owner gives it: `Base UI`, `TanStack Form`. A term `messages/terms.json` keeps is lowercase inside a sentence and capitalized where it stands alone, as a label does: `请输入 prompt`, `Prompt`.

## English text

- Sentence case: capitalize the first word and proper names only, as in `All tasks`, `Create task`, and `Recently viewed`.
- Contractions, as in speech: `Couldn't load comments`, `This can't be undone.`
- Quotes are curly, `“”`: `Delete “{name}”?`

## Every locale

The ellipsis is the single character `…`: `加载中…`, `Loading…`.

`messages/messages.test.ts` reports three periods in place of `…` and, in Chinese text, half-width punctuation, a missing space, and a space beside full-width punctuation. The rest of this file is yours to check.
