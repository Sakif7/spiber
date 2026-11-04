/**
 * How a text on the live page says which catalogue entry it came from.
 *
 * While a super admin is in edit mode every catalogue string carries its own
 * path, spelled in invisible characters at its end. The string then goes through
 * `t()`, components and the DOM untouched — ICU, truncation and `toUpperCase`
 * all leave it alone — and the click-to-edit overlay reads the path back off the
 * text node under the pointer. Nobody else ever receives the marks.
 *
 * U+2060 fences a mark; U+2061–U+2064 are base-4 digits. All five are
 * default-ignorable, and unlike the zero-width joiners they do not change how
 * Bengali conjuncts shape.
 */

const FENCE = "⁠";
const FIRST_DIGIT = 0x2061;
const MARK = /⁠([⁡-⁤]+)⁠/g;

function encode(key: string): string {
  let out = FENCE;
  for (let i = 0; i < key.length; i++) {
    const code = key.charCodeAt(i) & 0xff;
    for (const shift of [6, 4, 2, 0]) {
      out += String.fromCharCode(FIRST_DIGIT + ((code >> shift) & 3));
    }
  }
  return out + FENCE;
}

/** A key's mark as it sits in the page's text. */
export const markFor = encode;

/** A display value without its marks, for code that has to parse one. */
export function stripMarks(text: string): string {
  return text.replace(MARK, "");
}

function decode(digits: string): string {
  let out = "";
  for (let i = 0; i + 3 < digits.length; i += 4) {
    let code = 0;
    for (let j = 0; j < 4; j++) {
      code = (code << 2) | (digits.charCodeAt(i + j) - FIRST_DIGIT);
    }
    out += String.fromCharCode(code);
  }
  return out;
}

/** The catalogue paths marked inside a text, in order, without repeats. */
export function readMarks(text: string): string[] {
  const keys: string[] = [];
  for (const m of text.matchAll(MARK)) {
    const key = decode(m[1]);
    if (!keys.includes(key)) keys.push(key);
  }
  return keys;
}
