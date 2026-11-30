import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  isLiteralElement,
  isPluralElement,
  isPoundElement,
  isSelectElement,
  isTagElement,
  type MessageFormatElement,
  parse,
} from "@formatjs/icu-messageformat-parser";
import { describe, expect, test } from "vitest";
import { z } from "zod";

import { NAMESPACES } from "@/lib/i18n/messages";
import { routing, SOURCE_LOCALE } from "@/lib/i18n/routing";

const MESSAGES_DIR = import.meta.dirname;
const TARGET_LOCALES = routing.locales.filter(
  (locale) => locale !== SOURCE_LOCALE,
);

function namespaceFiles(locale: string) {
  return readdirSync(join(MESSAGES_DIR, locale))
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -".json".length))
    .sort();
}

/** 一个 namespace 的全部文案，key 是 next-intl 里用的点分路径（`taskList.empty`）。 */
function readMessages(locale: string, namespace: string) {
  const json: unknown = JSON.parse(
    readFileSync(join(MESSAGES_DIR, locale, `${namespace}.json`), "utf8"),
  );
  const messages = new Map<string, unknown>();
  const visit = (value: unknown, path: string) => {
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      for (const [key, child] of Object.entries(value)) {
        visit(child, path ? `${path}.${key}` : key);
      }
    } else {
      messages.set(path, value);
    }
  };
  visit(json, "");
  return messages;
}

/** 文案不是非空字符串，或者不是合法的 ICU message 时返回原因。 */
function invalidReason(message: unknown) {
  if (typeof message !== "string") return "不是字符串";
  if (message.trim() === "") return "是空字符串";
  try {
    parse(message);
  } catch (error) {
    return `ICU 语法错误：${String(error)}`;
  }
}

// 私有区字符，代替 message 里不是字面文字的部分：排版检查看的是它们和旁边文字的关系。
/** 插值和 plural 里的 #：渲染成数字或西文。 */
const PLACEHOLDER = "";
/** plural、select：渲染成某一个分支，每个分支另算一段文字。 */
const BRANCHES = "";

/** message 渲染出来的各段文字：最外层一段，plural、select 的每个分支各一段；rich text 标签里的文字算在所在的那段里。 */
function renderedTexts(message: string) {
  const texts: string[] = [];
  const flatten = (elements: MessageFormatElement[]): string =>
    elements
      .map((element) => {
        if (isLiteralElement(element)) return element.value;
        if (isTagElement(element)) return flatten(element.children);
        if (isPluralElement(element) || isSelectElement(element)) {
          for (const option of Object.values(element.options)) {
            texts.push(flatten(option.value));
          }
          return BRANCHES;
        }
        return PLACEHOLDER;
      })
      .join("");
  texts.push(flatten(parse(message)));
  return texts;
}

const HAN = String.raw`\p{Script=Han}`;
const FULL_WIDTH_PUNCTUATION = "，。；：？！、（）“”";
const LATIN = `A-Za-z0-9${PLACEHOLDER}`;
/** .claude/rules/copy.md 里能按字符检查的规则；其余的（语气、句末标点）靠写的人和 review。 */
const TYPOGRAPHY: {
  problem: string;
  pattern: RegExp;
  chineseOnly?: true;
}[] = [
  { problem: "省略号写成 …，不用三个句点", pattern: /\.{3}/u },
  {
    problem: "中文旁边的标点用全角",
    // 三个句点由上一条报，这里不重复报。
    pattern: new RegExp(
      `(?<=${HAN})(?:[,;:?!()"]|\\.(?!\\.))|[,;:?!()"](?=${HAN})`,
      "u",
    ),
    chineseOnly: true,
  },
  {
    problem: "中文和西文、数字、插值之间空一格",
    pattern: new RegExp(`${HAN}[${LATIN}]|[${LATIN}]${HAN}`, "u"),
    chineseOnly: true,
  },
  {
    problem: "全角标点两边不留空格",
    pattern: new RegExp(
      `\\s[${FULL_WIDTH_PUNCTUATION}]|[${FULL_WIDTH_PUNCTUATION}]\\s`,
      "u",
    ),
    chineseOnly: true,
  },
];

/** 文案违反的排版规则，每条带上出问题的那几个字；不是合法 ICU message 的由 invalidReason 报。 */
function typographyProblems(message: unknown, locale: string) {
  if (typeof message !== "string" || invalidReason(message)) return [];
  const rules = TYPOGRAPHY.filter(
    ({ chineseOnly }) => !chineseOnly || locale.startsWith("zh"),
  );
  return renderedTexts(message).flatMap((text) =>
    rules.flatMap(({ problem, pattern }) => {
      const found = pattern.exec(text)?.[0];
      return found === undefined
        ? []
        : [`${problem}（“${found.replaceAll(PLACEHOLDER, "{…}")}”）`];
    }),
  );
}

describe("排版检查", () => {
  test.each([
    ["共 {total} 个任务", []],
    ["{title}：代码", []],
    ["删除“{name}”？", []],
    ["图片不能超过 {max} MB。", []],
    ["加载中...", ["省略号写成 …，不用三个句点（“...”）"]],
    ["名称已被占用,请换一个", ["中文旁边的标点用全角（“,”）"]],
    ["任务已被删除({id})", ["中文旁边的标点用全角（“(”）"]],
    ["只能上传图片.", ["中文旁边的标点用全角（“.”）"]],
    ["请输入prompt", ["中文和西文、数字、插值之间空一格（“入p”）"]],
    ["名称最多{max} 个字", ["中文和西文、数字、插值之间空一格（“多{…}”）"]],
    ["删除 “{name}”？", ["全角标点两边不留空格（“ “”）"]],
    // plural 的分支单独成段：# 和后面的字之间也要空格。
    [
      "共 {total, plural, other {#个任务}}",
      ["中文和西文、数字、插值之间空一格（“{…}个”）"],
    ],
    // rich text 标签不打断文字。
    [
      "查看<link>全部3 个任务</link>",
      ["中文和西文、数字、插值之间空一格（“部3”）"],
    ],
  ])("中文文案 %s", (message, problems) => {
    expect(typographyProblems(message, "zh")).toStrictEqual(problems);
  });

  test("中文的规则只查中文 locale，省略号每个 locale 都查", () => {
    expect(typographyProblems("3D模型, loading...", "en")).toStrictEqual([
      "省略号写成 …，不用三个句点（“...”）",
    ]);
  });
});

describe.each(routing.locales)("%s", (locale) => {
  test.each(NAMESPACES)("%s 的文案按 copy.md 排版", (namespace) => {
    const problems = [...readMessages(locale, namespace)].flatMap(
      ([key, message]) =>
        typographyProblems(message, locale).map(
          (problem) => `${key}: ${problem}`,
        ),
    );
    expect(problems).toStrictEqual([]);
  });

  test("namespace 文件和 NAMESPACES 一一对应", () => {
    expect(namespaceFiles(locale)).toStrictEqual([...NAMESPACES].sort());
  });

  test.each(NAMESPACES)(
    "%s 的文案都是非空、合法的 ICU message",
    (namespace) => {
      const invalid = [...readMessages(locale, namespace)].flatMap(
        ([key, message]) => {
          const reason = invalidReason(message);
          return reason ? [`${key}: ${reason}`] : [];
        },
      );
      expect(invalid).toStrictEqual([]);
    },
  );

  // LoadFailedAlert（features/task/components/load-failed-alert.tsx）把 retryLabel 用作重试按钮的可访问名称，
  // 按钮上显示的是 queryState.retry：可访问名称要以看得见的文字开头，语音控制才能按看到的字点到它。
  test("task 的每个 retryLabel 都以重试按钮上的 queryState.retry 开头", () => {
    const messages = readMessages(locale, "task");
    const retry = String(messages.get("queryState.retry"));
    const labels = [...messages].filter(([key]) => key.endsWith(".retryLabel"));
    expect(labels).not.toHaveLength(0);
    const mismatched = labels.flatMap(([key, label]) =>
      String(label).startsWith(retry) ? [] : [`${key}: ${String(label)}`],
    );
    expect(mismatched).toStrictEqual([]);
  });
});

/** message 用到的插值参数和 rich text 标签名，包括 plural、select 分支里的。 */
function argumentNames(message: unknown) {
  const names = new Set<string>();
  const visit = (elements: MessageFormatElement[]) => {
    for (const element of elements) {
      if (isLiteralElement(element) || isPoundElement(element)) continue;
      names.add(element.value);
      if (isPluralElement(element) || isSelectElement(element)) {
        for (const option of Object.values(element.options)) {
          visit(option.value);
        }
      }
      if (isTagElement(element)) visit(element.children);
    }
  };
  if (typeof message === "string") visit(parse(message));
  return [...names].sort();
}

const termsSchema = z.strictObject({
  keep: z.array(z.string().min(1)),
  translations: z.record(
    z.string().min(1),
    // 缺了哪个 locale 由下面的用例逐条报出，这里不要求齐全。
    z.partialRecord(z.enum(TARGET_LOCALES), z.string().min(1)),
  ),
});
const terms = termsSchema.parse(
  JSON.parse(readFileSync(join(MESSAGES_DIR, "terms.json"), "utf8")),
);

/** 源语言文案里出现的术语，对应 locale 的译文必须包含的写法；大小写不敏感，句首大写也算。 */
function requiredTerms(
  source: string,
  locale: (typeof TARGET_LOCALES)[number],
) {
  const lower = source.toLowerCase();
  return [
    ...terms.keep.filter((term) => lower.includes(term.toLowerCase())),
    ...Object.entries(terms.translations).flatMap(([term, translations]) => {
      const translation = translations[locale];
      return source.includes(term) && translation ? [translation] : [];
    }),
  ];
}

test.each(Object.keys(terms.translations))(
  "术语「%s」给每个非源语言都规定了译法",
  (term) => {
    expect(Object.keys(terms.translations[term]).sort()).toStrictEqual(
      [...TARGET_LOCALES].sort(),
    );
  },
);

describe.each(TARGET_LOCALES)("%s 对照 Source locale", (locale) => {
  test.each(NAMESPACES)("%s 的译文遵守 terms.json", (namespace) => {
    const target = readMessages(locale, namespace);
    const violations = [...readMessages(SOURCE_LOCALE, namespace)].flatMap(
      ([key, source]) => {
        if (typeof source !== "string") return [];
        const translation = String(target.get(key) ?? "").toLowerCase();
        return requiredTerms(source, locale)
          .filter((term) => !translation.includes(term.toLowerCase()))
          .map((term) => `${key}: 缺少「${term}」`);
      },
    );
    expect(violations).toStrictEqual([]);
  });

  test.each(NAMESPACES)("%s 的 key 和 Source locale 一致", (namespace) => {
    const source = readMessages(SOURCE_LOCALE, namespace);
    const target = readMessages(locale, namespace);
    expect([...target.keys()].sort()).toStrictEqual([...source.keys()].sort());
  });

  test.each(NAMESPACES)(
    "%s 的插值参数和标签和 Source locale 一致",
    (namespace) => {
      const source = readMessages(SOURCE_LOCALE, namespace);
      const target = readMessages(locale, namespace);
      const mismatched = [...source].flatMap(([key, message]) => {
        const expected = argumentNames(message).join(", ");
        const actual = argumentNames(target.get(key)).join(", ");
        return expected === actual
          ? []
          : [`${key}: {${actual}}，应为 {${expected}}`];
      });
      expect(mismatched).toStrictEqual([]);
    },
  );
});
