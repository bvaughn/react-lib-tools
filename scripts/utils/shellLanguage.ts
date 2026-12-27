import {
  StreamLanguage,
  type StreamParser,
  type StringStream
} from "@codemirror/language";
import { shell } from "@codemirror/legacy-modes/mode/shell";

type State = {
  /** The next word is the name of a command (rather than an argument) */
  commandPosition: boolean;
  /** Within a variable assignment prefix (e.g. "FOO=bar npm"), which precedes the command */
  assignment: boolean;
  /** Following "for" or "case", where "in" is a reserved word */
  expectsIn: boolean;
  /** The current line ended with a "\", so the next one is part of the same command */
  continued: boolean;
  /** Used by the CodeMirror parser; not empty within e.g. a multi-line string */
  tokens: unknown[];
};

// The cast is needed because this package has its own (equivalent) copy of the StreamParser type
const shellParser = shell as unknown as StreamParser<State>;

/** Reserved words that are followed by another command */
const COMMAND_PREFIXES = new Set([
  "do",
  "elif",
  "else",
  "if",
  "then",
  "until",
  "while"
]);

/**
 * CodeMirror's shell parser only highlights a fixed list of commands (e.g. "npm" but not "pnpm" or "yarn"),
 * and highlights them anywhere (e.g. the "start" in "npm start").
 * This highlights any word that's in the position of a command instead.
 */
export const shellLanguage = StreamLanguage.define<State>({
  ...shellParser,
  startState: (indentUnit) => ({
    ...shellParser.startState!(indentUnit),
    commandPosition: true,
    assignment: false,
    expectsIn: false,
    continued: false
  }),
  blankLine: (state) => {
    state.continued = false;
  },
  token: (stream, state) => {
    const style = getStyle(stream, state);

    if (stream.eol()) {
      // An odd number of trailing backslashes, outside of a comment
      state.continued =
        style !== "comment" && /(?<!\\)(\\\\)*\\$/.test(stream.string);
    }

    return style;
  }
});

function getStyle(stream: StringStream, state: State) {
  // Within e.g. a multi-line string
  if (state.tokens.length > 0) {
    return shellParser.token(stream, state);
  }

  if (stream.sol()) {
    state.assignment = false;

    if (!state.continued) {
      state.commandPosition = true;
      state.expectsIn = false;

      // Shell prompt (e.g. "$ npm install")
      if (stream.match(/^\$(?=\s|$)/)) {
        return null;
      }
    }
  }

  if (stream.eatSpace()) {
    state.assignment = false;
    return null;
  }

  // Redirects (e.g. "2>&1"), grouping characters, and line continuations
  if (stream.match(/^(&>|>[&|]?|<&|[{})!]|\\$)/)) {
    return null;
  }

  // Separators (e.g. "&&")
  if (stream.match(/^[;|&(]+/)) {
    state.commandPosition = true;
    state.assignment = false;
    state.expectsIn = false;
    return null;
  }

  if (state.commandPosition && !state.assignment) {
    if (stream.match(/^\w+\+?=/, false)) {
      state.assignment = true;
    } else if (stream.match(/^[\w@./~][\w@./~+-]*(?=[\s;|&()<>]|$)/)) {
      const word = stream.current();
      state.commandPosition = COMMAND_PREFIXES.has(word);
      state.expectsIn = word === "for" || word === "case";
      return "keyword";
    }
  }

  const style = shellParser.token(stream, state);
  if (!state.assignment) {
    state.commandPosition = false;
  }

  if (state.expectsIn && stream.current() === "in") {
    state.expectsIn = false;
    return style;
  }

  // The CodeMirror parser also highlights command and reserved words that are used as arguments
  return style === "builtin" || style === "keyword" ? null : style;
}
