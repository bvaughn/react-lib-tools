// @vitest-environment node

import { describe, expect, test } from "vitest";
import { syntaxHighlight, type Language } from "./syntax-highlight";

// Reverses the HTML conversion so output can be compared to the original code
function toPlainText(html: string) {
  return html
    .split("\n")
    .map((line) =>
      line === "<div>&nbsp;</div>"
        ? ""
        : line
            .replace(/<[^>]+>/g, "")
            .replace(/&#(\d+);/g, (_, code) =>
              String.fromCharCode(parseInt(code))
            )
    )
    .join("\n");
}

const SAMPLES: Record<Language, string> = {
  CSS: `.badge {\n  color: red;\n}`,
  HTML: `<div class="example">\n  <span>Text & more</span>\n</div>`,
  JS: `const value = 1;\n\nfunction add(a, b) {\n  return a + b;\n}`,
  JSON: `{\n  "key": "value",\n  "list": [1, true, null]\n}`,
  JSX: `const element = <div className="foo">{value}</div>;`,
  SH: `# Install\nnpm install --save-dev @types/react@18\n\necho "a < b" && yarn why react`,
  TS: `type Props = { value: number };\n\nconst add = (a: number, b: number): number => a + b;`,
  TSX: `function Example({ value }: { value: string }) {\n  return <Badge intent="success">{value}</Badge>;\n}`
};

describe("syntaxHighlight", () => {
  test.each(Object.entries(SAMPLES))(
    "should preserve the original %s code",
    async (language, code) => {
      const html = await syntaxHighlight(code, language as Language);

      expect(toPlainText(html)).toBe(code);
    }
  );

  test.each(Object.entries(SAMPLES))(
    "should apply token classes to %s code",
    async (language, code) => {
      const html = await syntaxHighlight(code, language as Language);

      expect(html).toMatch(/class="tok-[a-zA-Z]+"/);
    }
  );

  test("should render one div per line", async () => {
    const html = await syntaxHighlight("const a = 1;\n\nconst b = 2;", "TS");
    const lines = html.split("\n");

    expect(lines).toHaveLength(3);
    expect(lines.every((line) => /^<div>.*<\/div>$/.test(line))).toBe(true);
    expect(lines[1]).toBe("<div>&nbsp;</div>");
  });

  test("should escape HTML characters", async () => {
    const html = await syntaxHighlight("const a = b < c && d > e;", "TS");

    // Outside of the generated markup, only escaped entities should remain
    const text = html.replace(/<\/?(div|span)[^>]*>/g, "");
    expect(text).not.toMatch(/[<>]|&(?!#\d+;)/);
    expect(html).toContain("&#60;");
    expect(html).toContain("&#38;&#38;");
    expect(html).toContain("&#62;");
  });

  describe("shell commands", () => {
    async function getTokens(code: string, type: string) {
      const html = await syntaxHighlight(code, "SH");
      return Array.from(
        html.matchAll(new RegExp(`class="tok-${type}">([^<]*)<`, "g")),
        (match) => match[1]
      );
    }

    test.each([
      ["npm install react", ["npm"]],
      ["pnpm add react\nyarn add react", ["pnpm", "yarn"]],
      // Arguments that are also the names of commands
      ["npm start && npm install node", ["npm", "npm"]],
      ["cat file.txt | grep foo; ./run.sh", ["cat", "grep", "./run.sh"]],
      ["NODE_ENV=test npx vitest", ["npx"]],
      ["npm install \\\n  react", ["npm"]],
      ["npm test > log.txt 2>&1", ["npm"]],
      ["echo 'one\ntwo'", ["echo"]],
      // Reserved words used as arguments
      ["npm config set x=y", ["npm"]],
      ["git log --grep exit in export do", ["git"]],
      // Words following a command that isn't highlighted
      ["$CMD npm install", []],
      ['"$x" npm', []],
      ["'quoted' x", []],
      ["foo:bar x", []],
      ["g++ x.c", ["g++"]],
      ['echo "a\nnpm b" npm', ["echo"]],
      // Assignment prefixes
      ["FOO=bar npm i", ["npm"]],
      ['FOO="a b" BAR=$(date) npm i', ["npm"]],
      ["FOO=bar \\\n  npm i", ["npm"]],
      // Line continuations
      ["# comment \\\nnpm i", ["npm"]],
      ["echo a\\\\\nnpm i", ["echo", "npm"]],
      ["npm test && \\\n  yarn", ["npm", "yarn"]],
      // Reserved words followed by commands
      ["for f in a b; do echo $f; done", ["for", "in", "do", "echo", "done"]],
      [
        "if npm test; then yarn; else pnpm i; fi",
        ["if", "npm", "then", "yarn", "else", "pnpm", "fi"]
      ],
      ["{ npm i; }", ["npm"]],
      // Shell prompts
      ["$ npm install react", ["npm"]],
      // Separators and redirects
      ["cd a;ls&&pwd", ["cd", "ls", "pwd"]],
      ["npm test &> log", ["npm"]],
      ["echo a\\;b", ["echo"]]
    ])("should highlight command names in %j", async (code, expected) => {
      expect(await getTokens(code, "keyword")).toEqual(expected);
    });

    test("should highlight options", async () => {
      expect(
        await getTokens("npm install -D --save-exact react", "propertyName")
      ).toEqual(["-D", "--save-exact"]);
    });
  });

  test("should not repeat unstyled text at the end of the code", async () => {
    expect(toPlainText(await syntaxHighlight("<b>a</b> text", "HTML"))).toBe(
      "<b>a</b> text"
    );
  });

  test("should normalize Windows line endings", async () => {
    expect(await syntaxHighlight("const a = 1;\r\nconst b = 2;", "TS")).toBe(
      await syntaxHighlight("const a = 1;\nconst b = 2;", "TS")
    );
  });
});
