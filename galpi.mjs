#!/usr/bin/env node
/*!
@noble/hashes 2.5.0
The MIT License (MIT)

Copyright (c) 2022 Paul Miller (https://paulmillr.com)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the “Software”), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

node-diff3 4.0.0
### The MIT License (MIT)

diff function extracted from Project Synchrotron.

For more detail please visit:
- https://leastfixedpoint.com/tonyg/kcbbs/projects/synchrotron.html
- https://github.com/tonyg/synchrotron

Copyright (c) 2006, 2008 Tony Garnock-Jones &lt;tonyg@lshift.net&gt;<br/>
Copyright (c) 2006, 2008 LShift Ltd. &lt;query@lshift.net&gt;<br/>
Copyright (c) 2019-2026 Bryan Housel &lt;bhousel@gmail.com&gt;<br/>

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation files
(the "Software"), to deal in the Software without restriction,
including without limitation the rights to use, copy, modify, merge,
publish, distribute, sublicense, and/or sell copies of the Software,
and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS
BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN
ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

fflate 0.8.4
MIT License

Copyright (c) 2026 Arjun Barrett

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// src/cli.ts
import { open, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";

// hello.py
var hello_default = 'def print_message():\n    print("hello world")\n\n\ndef print_git():\n    print("hello git")\n\n\nif __name__ == "__main__":\n    print_message()\n';

// src/core/files.ts
var limits = {
  files: 40,
  fileBytes: 24576,
  treeBytes: 12e4,
  lines: 360,
  commits: 100,
  refs: 20,
  commands: 450,
  session: 64e4,
  all: 6 * 1024 * 1024,
  operations: 2800
};
var LessonError = class extends Error {
  constructor(message2, tip2 = "") {
    super(message2);
    this.tip = tip2;
    this.name = "LessonError";
  }
  tip;
};
function need(condition, message2, tip2 = "") {
  if (!condition) throw new LessonError(message2, tip2);
}
function describe(e) {
  return e instanceof LessonError ? e.message + (e.tip ? " " + e.tip : "") : e instanceof Error ? e.message : "입력과 실습 상태를 확인해 주세요.";
}
var utf8 = (s) => new TextEncoder().encode(s);
var size = (s) => utf8(s).length;
var compare = (a, b) => a === b ? 0 : a < b ? -1 : 1;
function sortBytes(a, b) {
  const one = utf8(a), two = utf8(b);
  const common = Math.min(one.length, two.length);
  for (let j = 0; j < common; j++) if (one[j] !== two[j]) return one[j] - two[j];
  return one.length - two.length;
}
var safeText = (s) => !/[\p{Cs}\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s);
function message(s) {
  const text2 = s.trim();
  need(
    text2.length > 0 && text2.length <= 160 && safeText(text2) && !/[\t\n\u2028\u2029]/.test(text2),
    "커밋 설명을 한 줄로 1~160자 적어 주세요.",
    'git commit -m "인사 문구 추가"'
  );
  return text2;
}
var device = /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i;
function allowed(s) {
  return s.length <= 48 && /^[a-z0-9가-힣_][가-힣a-z0-9_.-]*$/i.test(s) && !s.endsWith(".") && !device.test(s);
}
function pathOf(value) {
  const path = value.normalize("NFC");
  const parts = path.split("/");
  need(
    path.length <= 96 && size(path) <= 180 && parts.length <= 4 && parts.every((s) => s === ".gitignore" || allowed(s)),
    "파일 이름이나 폴더 구분을 확인하세요.",
    "한글·영문·숫자·밑줄로 시작하고 공백 없이 입력하세요. 예시 docs/intro.md"
  );
  need(!parts.slice(0, -1).includes(".gitignore"), "폴더 이름으로 .gitignore를 사용할 수 없습니다.");
  return path;
}
function refName(value) {
  const name = value.normalize("NFC");
  const parts = name.split("/");
  need(
    name.length <= 60 && parts.length <= 4 && parts.every((v) => allowed(v) && !v.toLowerCase().endsWith(".lock")) && !name.includes("..") && !/^(?:HEAD|FETCH_HEAD|ORIG_HEAD|MERGE_HEAD|origin|refs)(?:\/|$)/i.test(name) && !/^[0-9a-f]{7,}$/i.test(name),
    "브랜치·태그 이름을 확인하세요.",
    "공백 없는 이름을 사용하세요. 예시 feature/greeting"
  );
  return name;
}
function assertRefFree(list, name) {
  need(list.size < limits.refs, "브랜치와 태그는 종류별로 20개까지 만들 수 있습니다.");
  for (const other of list.keys()) {
    const a = other.toLowerCase(), b = name.toLowerCase();
    need(
      a !== b && !a.startsWith(b + "/") && !b.startsWith(a + "/"),
      "이름이 다른 참조와 겹칩니다.",
      "이미 있는 브랜치로 이동하려면 git switch 이름을 쓰세요."
    );
  }
}
function content(value) {
  const s = value.replace(/\r\n?/g, "\n");
  need(
    size(s) <= limits.fileBytes && s.split("\n").length <= limits.lines,
    "한 파일은 UTF-8 24 KiB, 360줄 이내로 작성하세요."
  );
  need(safeText(s), "텍스트 파일에 지원하지 않는 문자가 있습니다.");
  return s;
}
function checkFiles(files) {
  need(files.size <= limits.files, "실습 파일은 40개까지 만들 수 있습니다.");
  let bytes = 0;
  const paths2 = /* @__PURE__ */ new Set(), directories = /* @__PURE__ */ new Map();
  for (const [path, s] of files) {
    need(path === pathOf(path) && content(s) === s, "파일 이름과 줄바꿈을 확인하세요.");
    const key = path.toLowerCase();
    const parts = path.split("/");
    need(!paths2.has(key) && !directories.has(key), "파일과 폴더 이름이 겹칩니다. 대소문자도 확인하세요.");
    for (let i2 = 1; i2 < parts.length; i2++) {
      const d = parts.slice(0, i2).join("/"), k = d.toLowerCase();
      need(
        !paths2.has(k) && (!directories.has(k) || directories.get(k) === d),
        "폴더와 파일 이름이 겹칩니다. 대소문자도 확인하세요."
      );
      directories.set(k, d);
    }
    paths2.add(key);
    bytes += size(s);
  }
  need(bytes <= limits.treeBytes, "작업 공간이 큽니다. 파일 본문을 합해 120,000바이트까지 지원합니다.");
}
function paths(...trees) {
  const all = /* @__PURE__ */ new Set();
  for (const map of trees) for (const name of map.keys()) all.add(name);
  return [...all].sort(sortBytes);
}
function apply(tree, name, value) {
  if (value === void 0) tree.delete(name);
  else tree.set(name, value);
}
function same(a, b) {
  return a.size === b.size && [...a].every(([name, value]) => b.get(name) === value);
}
var code = (a, b) => a === b ? " " : a === void 0 ? "A" : b === void 0 ? "D" : "M";

// node_modules/@noble/hashes/_u64.js
var fromNumH = (n) => n / 2 ** 32 | 0;
var fromNumL = (n) => n >>> 0;
function setU64FromNum(view, byteOffset, n, isLE) {
  const h = fromNumH(n);
  const l = fromNumL(n);
  view.setUint32(byteOffset, isLE ? l : h, isLE);
  view.setUint32(byteOffset + 4, isLE ? h : l, isLE);
}

// node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
var atitle = (title) => title ? '"'.concat(title, '" ') : "";
function anumber(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
  return n;
}
function abool(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle(title) + "expected boolean, got type=" + typeof value);
  return value;
}
function abytes(value, length, title = "") {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber(length, "length");
  const bytes = isBytes(value);
  const ofLen = length !== void 0 ? " of length ".concat(length) : "";
  const got = bytes ? "length=".concat(value.length) : "type=".concat(typeof value);
  const message2 = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message2);
  throw new RangeError(message2);
}
function aexists(instance, checkFinished = true) {
  if (checkFinished !== true && checkFinished !== false)
    throw new TypeError('"checkFinished" expected boolean, got type=' + typeof checkFinished);
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
function aoutput(out, instance) {
  abytes(out, void 0, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i2) => i2.toString(16).padStart(2, "0"));
function bytesToHex(bytes) {
  abytes(bytes);
  if (hasHexBuiltin)
    return bytes.toHex();
  const batch = [];
  let hex = "";
  for (const byte of bytes) {
    batch.push(hexes[byte]);
    if (batch.length === 4096) {
      hex += batch.join("");
      batch.length = 0;
    }
  }
  return hex + batch.join("");
}
function asciiToBase16(ch) {
  return ch >= 48 && ch <= 57 ? ch - 48 : ch >= 65 && ch <= 70 ? ch - (65 - 10) : ch >= 97 && ch <= 102 ? ch - (97 - 10) : void 0;
}
function hexToBytes(hex) {
  if (typeof hex !== "string")
    throw new TypeError("hex string expected, got " + typeof hex);
  if (hasHexBuiltin) {
    try {
      return Uint8Array.fromHex(hex);
    } catch (error) {
      if (error instanceof SyntaxError)
        throw new RangeError(error.message);
      throw error;
    }
  }
  const hl = hex.length;
  const al = hl / 2;
  if (hl % 2)
    throw new RangeError("hex string expected, got unpadded hex of length " + hl);
  const array = new Uint8Array(al);
  for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
    const n1 = asciiToBase16(hex.charCodeAt(hi));
    const n2 = asciiToBase16(hex.charCodeAt(hi + 1));
    if (n1 === void 0 || n2 === void 0) {
      const char = hex[hi] + hex[hi + 1];
      throw new RangeError('hex string expected, got non-hex character "' + char + '" at index ' + hi);
    }
    array[ai] = n1 * 16 + n2;
  }
  return array;
}
function concatBytes(...arrays) {
  let sum = 0;
  for (let i2 = 0; i2 < arrays.length; i2++) {
    const a = arrays[i2];
    abytes(a);
    sum += a.length;
  }
  const res = new Uint8Array(sum);
  for (let i2 = 0, pad = 0; i2 < arrays.length; i2++) {
    const a = arrays[i2];
    res.set(a, pad);
    pad += a.length;
  }
  return res;
}
function _initHasher(hashC, hashCons, info) {
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  if (info)
    Object.assign(hashC, info);
  return Object.freeze(hashC);
}
function _createHasher(hashCons, info) {
  const hashC = (msg, opts) => {
    const h = hashCons(opts);
    try {
      return h.update(msg).digest();
    } catch (error) {
      h.destroy();
      throw error;
    }
  };
  return _initHasher(hashC, hashCons, info);
}

// node_modules/@noble/hashes/_md.js
var HashMD = class {
  blockLen;
  outputLen;
  canXOF = false;
  padOffset;
  isLE;
  // For partial updates less than block size
  buffer;
  view;
  finished = false;
  length = 0;
  pos = 0;
  destroyed = false;
  constructor(blockLen, outputLen, padOffset, isLE) {
    anumber(blockLen, "blockLen");
    anumber(outputLen, "outputLen");
    anumber(padOffset, "padOffset");
    abool(isLE, "isLE");
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    let processed = false;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        if (len - pos < 2 * blockLen && data.byteLength - pos >= blockLen) {
          buffer.set(len === blockLen ? data : data.subarray(pos, pos + blockLen));
          this.process(view, 0);
          buffer.fill(0);
          pos += blockLen;
          processed = true;
          continue;
        }
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        processed = true;
        continue;
      }
      buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
        processed = true;
      }
    }
    this.length += data.length;
    if (processed)
      this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    buffer.fill(0, pos);
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      buffer.fill(0);
    }
    setU64FromNum(view, blockLen - 8, this.length * 8, isLE);
    this.process(view, 0);
    this.roundClean();
    const len = this.outputLen;
    const outLen = len / 4;
    const state = this.get();
    if (len % 4 || outLen > state.length)
      throw new Error("invalid outputLen");
    for (let i2 = 0, p = 0; i2 < outLen; i2++, p += 4) {
      const w = state[i2];
      if (isLE) {
        out[p] = w;
        out[p + 1] = w >>> 8;
        out[p + 2] = w >>> 16;
        out[p + 3] = w >>> 24;
      } else {
        out[p] = w >>> 24;
        out[p + 1] = w >>> 16;
        out[p + 2] = w >>> 8;
        out[p + 3] = w;
      }
    }
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneIntoMeta(to) {
    const { buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (pos)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};

// node_modules/@noble/hashes/legacy.js
var SHA1_IV = /* @__PURE__ */ Uint32Array.from([
  1732584193,
  4023233417,
  2562383102,
  271733878,
  3285377520
]);
var SHA1_W = /* @__PURE__ */ new Int32Array(/* @__PURE__ */ new ArrayBuffer(64));
var _SHA1 = class extends HashMD {
  A = SHA1_IV[0] | 0;
  B = SHA1_IV[1] | 0;
  C = SHA1_IV[2] | 0;
  D = SHA1_IV[3] | 0;
  E = SHA1_IV[4] | 0;
  constructor() {
    super(64, 20, 8, false);
  }
  get() {
    const { A, B, C, D, E } = this;
    return [A, B, C, D, E];
  }
  set(A, B, C, D, E) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
  }
  _cloneInto(to) {
    (to ||= new this.constructor()).set(...this.get());
    return this._cloneIntoMeta(to);
  }
  // BEGIN generated SHA-1 compression
  // Generated by test/misc/unrolled-legacy.js from RFC 3174. Do not edit by hand.
  // prettier-ignore
  process(view, offset) {
    for (let i2 = 0; i2 < 16; i2++, offset += 4)
      SHA1_W[i2] = view.getInt32(offset, false);
    let { A, B, C, D, E } = this;
    let x2, W;
    for (let i2 = 0; i2 < 15; i2 += 5) {
      E = (((E + 1518500249 | 0) + SHA1_W[i2] | 0) + (D ^ B & (C ^ D)) | 0) + (A << 5 | A >>> 27) | 0;
      B = B << 30 | B >>> 2;
      D = (((D + 1518500249 | 0) + SHA1_W[i2 + 1] | 0) + (C ^ A & (B ^ C)) | 0) + (E << 5 | E >>> 27) | 0;
      A = A << 30 | A >>> 2;
      C = (((C + 1518500249 | 0) + SHA1_W[i2 + 2] | 0) + (B ^ E & (A ^ B)) | 0) + (D << 5 | D >>> 27) | 0;
      E = E << 30 | E >>> 2;
      B = (((B + 1518500249 | 0) + SHA1_W[i2 + 3] | 0) + (A ^ D & (E ^ A)) | 0) + (C << 5 | C >>> 27) | 0;
      D = D << 30 | D >>> 2;
      A = (((A + 1518500249 | 0) + SHA1_W[i2 + 4] | 0) + (E ^ C & (D ^ E)) | 0) + (B << 5 | B >>> 27) | 0;
      C = C << 30 | C >>> 2;
    }
    E = (((E + 1518500249 | 0) + SHA1_W[15] | 0) + (D ^ B & (C ^ D)) | 0) + (A << 5 | A >>> 27) | 0;
    B = B << 30 | B >>> 2;
    x2 = SHA1_W[13] ^ SHA1_W[8] ^ SHA1_W[2] ^ SHA1_W[0];
    W = SHA1_W[0] = x2 << 1 | x2 >>> 31;
    D = (((D + 1518500249 | 0) + W | 0) + (C ^ A & (B ^ C)) | 0) + (E << 5 | E >>> 27) | 0;
    A = A << 30 | A >>> 2;
    x2 = SHA1_W[14] ^ SHA1_W[9] ^ SHA1_W[3] ^ SHA1_W[1];
    W = SHA1_W[1] = x2 << 1 | x2 >>> 31;
    C = (((C + 1518500249 | 0) + W | 0) + (B ^ E & (A ^ B)) | 0) + (D << 5 | D >>> 27) | 0;
    E = E << 30 | E >>> 2;
    x2 = SHA1_W[15] ^ SHA1_W[10] ^ SHA1_W[4] ^ SHA1_W[2];
    W = SHA1_W[2] = x2 << 1 | x2 >>> 31;
    B = (((B + 1518500249 | 0) + W | 0) + (A ^ D & (E ^ A)) | 0) + (C << 5 | C >>> 27) | 0;
    D = D << 30 | D >>> 2;
    x2 = SHA1_W[0] ^ SHA1_W[11] ^ SHA1_W[5] ^ SHA1_W[3];
    W = SHA1_W[3] = x2 << 1 | x2 >>> 31;
    A = (((A + 1518500249 | 0) + W | 0) + (E ^ C & (D ^ E)) | 0) + (B << 5 | B >>> 27) | 0;
    C = C << 30 | C >>> 2;
    for (let i2 = 20; i2 < 40; i2 += 5) {
      x2 = SHA1_W[i2 + 13 & 15] ^ SHA1_W[i2 + 8 & 15] ^ SHA1_W[i2 + 2 & 15] ^ SHA1_W[i2 & 15];
      W = SHA1_W[i2 & 15] = x2 << 1 | x2 >>> 31;
      E = (((E + 1859775393 | 0) + W | 0) + (B ^ (C ^ D)) | 0) + (A << 5 | A >>> 27) | 0;
      B = B << 30 | B >>> 2;
      x2 = SHA1_W[i2 + 14 & 15] ^ SHA1_W[i2 + 9 & 15] ^ SHA1_W[i2 + 3 & 15] ^ SHA1_W[i2 + 1 & 15];
      W = SHA1_W[i2 + 1 & 15] = x2 << 1 | x2 >>> 31;
      D = (((D + 1859775393 | 0) + W | 0) + (A ^ (B ^ C)) | 0) + (E << 5 | E >>> 27) | 0;
      A = A << 30 | A >>> 2;
      x2 = SHA1_W[i2 + 15 & 15] ^ SHA1_W[i2 + 10 & 15] ^ SHA1_W[i2 + 4 & 15] ^ SHA1_W[i2 + 2 & 15];
      W = SHA1_W[i2 + 2 & 15] = x2 << 1 | x2 >>> 31;
      C = (((C + 1859775393 | 0) + W | 0) + (E ^ (A ^ B)) | 0) + (D << 5 | D >>> 27) | 0;
      E = E << 30 | E >>> 2;
      x2 = SHA1_W[i2 & 15] ^ SHA1_W[i2 + 11 & 15] ^ SHA1_W[i2 + 5 & 15] ^ SHA1_W[i2 + 3 & 15];
      W = SHA1_W[i2 + 3 & 15] = x2 << 1 | x2 >>> 31;
      B = (((B + 1859775393 | 0) + W | 0) + (D ^ (E ^ A)) | 0) + (C << 5 | C >>> 27) | 0;
      D = D << 30 | D >>> 2;
      x2 = SHA1_W[i2 + 1 & 15] ^ SHA1_W[i2 + 12 & 15] ^ SHA1_W[i2 + 6 & 15] ^ SHA1_W[i2 + 4 & 15];
      W = SHA1_W[i2 + 4 & 15] = x2 << 1 | x2 >>> 31;
      A = (((A + 1859775393 | 0) + W | 0) + (C ^ (D ^ E)) | 0) + (B << 5 | B >>> 27) | 0;
      C = C << 30 | C >>> 2;
    }
    for (let i2 = 40; i2 < 60; i2 += 5) {
      x2 = SHA1_W[i2 + 13 & 15] ^ SHA1_W[i2 + 8 & 15] ^ SHA1_W[i2 + 2 & 15] ^ SHA1_W[i2 & 15];
      W = SHA1_W[i2 & 15] = x2 << 1 | x2 >>> 31;
      E = (((E + (2400959708 | 0) | 0) + W | 0) + (B & C | D & (B | C)) | 0) + (A << 5 | A >>> 27) | 0;
      B = B << 30 | B >>> 2;
      x2 = SHA1_W[i2 + 14 & 15] ^ SHA1_W[i2 + 9 & 15] ^ SHA1_W[i2 + 3 & 15] ^ SHA1_W[i2 + 1 & 15];
      W = SHA1_W[i2 + 1 & 15] = x2 << 1 | x2 >>> 31;
      D = (((D + (2400959708 | 0) | 0) + W | 0) + (A & B | C & (A | B)) | 0) + (E << 5 | E >>> 27) | 0;
      A = A << 30 | A >>> 2;
      x2 = SHA1_W[i2 + 15 & 15] ^ SHA1_W[i2 + 10 & 15] ^ SHA1_W[i2 + 4 & 15] ^ SHA1_W[i2 + 2 & 15];
      W = SHA1_W[i2 + 2 & 15] = x2 << 1 | x2 >>> 31;
      C = (((C + (2400959708 | 0) | 0) + W | 0) + (E & A | B & (E | A)) | 0) + (D << 5 | D >>> 27) | 0;
      E = E << 30 | E >>> 2;
      x2 = SHA1_W[i2 & 15] ^ SHA1_W[i2 + 11 & 15] ^ SHA1_W[i2 + 5 & 15] ^ SHA1_W[i2 + 3 & 15];
      W = SHA1_W[i2 + 3 & 15] = x2 << 1 | x2 >>> 31;
      B = (((B + (2400959708 | 0) | 0) + W | 0) + (D & E | A & (D | E)) | 0) + (C << 5 | C >>> 27) | 0;
      D = D << 30 | D >>> 2;
      x2 = SHA1_W[i2 + 1 & 15] ^ SHA1_W[i2 + 12 & 15] ^ SHA1_W[i2 + 6 & 15] ^ SHA1_W[i2 + 4 & 15];
      W = SHA1_W[i2 + 4 & 15] = x2 << 1 | x2 >>> 31;
      A = (((A + (2400959708 | 0) | 0) + W | 0) + (C & D | E & (C | D)) | 0) + (B << 5 | B >>> 27) | 0;
      C = C << 30 | C >>> 2;
    }
    for (let i2 = 60; i2 < 80; i2 += 5) {
      x2 = SHA1_W[i2 + 13 & 15] ^ SHA1_W[i2 + 8 & 15] ^ SHA1_W[i2 + 2 & 15] ^ SHA1_W[i2 & 15];
      W = SHA1_W[i2 & 15] = x2 << 1 | x2 >>> 31;
      E = (((E + (3395469782 | 0) | 0) + W | 0) + (B ^ (C ^ D)) | 0) + (A << 5 | A >>> 27) | 0;
      B = B << 30 | B >>> 2;
      x2 = SHA1_W[i2 + 14 & 15] ^ SHA1_W[i2 + 9 & 15] ^ SHA1_W[i2 + 3 & 15] ^ SHA1_W[i2 + 1 & 15];
      W = SHA1_W[i2 + 1 & 15] = x2 << 1 | x2 >>> 31;
      D = (((D + (3395469782 | 0) | 0) + W | 0) + (A ^ (B ^ C)) | 0) + (E << 5 | E >>> 27) | 0;
      A = A << 30 | A >>> 2;
      x2 = SHA1_W[i2 + 15 & 15] ^ SHA1_W[i2 + 10 & 15] ^ SHA1_W[i2 + 4 & 15] ^ SHA1_W[i2 + 2 & 15];
      W = SHA1_W[i2 + 2 & 15] = x2 << 1 | x2 >>> 31;
      C = (((C + (3395469782 | 0) | 0) + W | 0) + (E ^ (A ^ B)) | 0) + (D << 5 | D >>> 27) | 0;
      E = E << 30 | E >>> 2;
      x2 = SHA1_W[i2 & 15] ^ SHA1_W[i2 + 11 & 15] ^ SHA1_W[i2 + 5 & 15] ^ SHA1_W[i2 + 3 & 15];
      W = SHA1_W[i2 + 3 & 15] = x2 << 1 | x2 >>> 31;
      B = (((B + (3395469782 | 0) | 0) + W | 0) + (D ^ (E ^ A)) | 0) + (C << 5 | C >>> 27) | 0;
      D = D << 30 | D >>> 2;
      x2 = SHA1_W[i2 + 1 & 15] ^ SHA1_W[i2 + 12 & 15] ^ SHA1_W[i2 + 6 & 15] ^ SHA1_W[i2 + 4 & 15];
      W = SHA1_W[i2 + 4 & 15] = x2 << 1 | x2 >>> 31;
      A = (((A + (3395469782 | 0) | 0) + W | 0) + (C ^ (D ^ E)) | 0) + (B << 5 | B >>> 27) | 0;
      C = C << 30 | C >>> 2;
    }
    this.set(A + this.A | 0, B + this.B | 0, C + this.C | 0, D + this.D | 0, E + this.E | 0);
  }
  // END generated SHA-1 compression
  roundClean() {
    for (let i2 = 0; i2 < 16; i2++)
      SHA1_W[i2] = 0;
  }
  destroy() {
    this.destroyed = true;
    this.set(0, 0, 0, 0, 0);
    this.buffer.fill(0);
  }
};
var sha1 = /* @__PURE__ */ _createHasher(() => new _SHA1());

// node_modules/fflate/esm/index.mjs
import { createRequire } from "module";
var require2 = createRequire("/");
var _a;
var Worker;
var isMarkedAsUntransferable;
try {
  _a = require2("worker_threads"), Worker = _a.Worker, isMarkedAsUntransferable = _a.isMarkedAsUntransferable;
} catch (e) {
}
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start2) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start2 += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flm = /* @__PURE__ */ hMap(flt, 9, 0);
var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var wbits = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
};
var wbits16 = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
  d[o + 2] |= v >> 16;
};
var hTree = function(d, mb) {
  var t = [];
  for (var i2 = 0; i2 < d.length; ++i2) {
    if (d[i2])
      t.push({ s: i2, f: d[i2] });
  }
  var s = t.length;
  var t2 = t.slice();
  if (s <= 1) {
    var c = s && t[0].s;
    var v = new u8(c + 1);
    v[c] = 1;
    return { t: v, l: 1 };
  }
  t.sort(function(a, b) {
    return a.f - b.f;
  });
  t.push({ s: -1, f: 25001 });
  var l = t[0], r = t[1], i0 = 0, i1 = 1, i22 = 2;
  t[0] = { s: -1, f: l.f + r.f, l, r };
  while (i1 != s - 1) {
    l = t[t[i0].f < t[i22].f ? i0++ : i22++];
    r = t[i0 != i1 && t[i0].f < t[i22].f ? i0++ : i22++];
    t[i1++] = { s: -1, f: l.f + r.f, l, r };
  }
  var maxSym = t2[0].s;
  for (var i2 = 1; i2 < s; ++i2) {
    if (t2[i2].s > maxSym)
      maxSym = t2[i2].s;
  }
  var tr = new u16(maxSym + 1);
  var mbt = ln(t[i1 - 1], tr, 0);
  if (mbt > mb) {
    var i2 = 0, dt = 0;
    var lft = mbt - mb, cst = 1 << lft;
    t2.sort(function(a, b) {
      return tr[b.s] - tr[a.s] || a.f - b.f;
    });
    for (; i2 < s; ++i2) {
      var i2_1 = t2[i2].s;
      if (tr[i2_1] > mb) {
        dt += cst - (1 << mbt - tr[i2_1]);
        tr[i2_1] = mb;
      } else
        break;
    }
    dt >>= lft;
    while (dt > 0) {
      var i2_2 = t2[i2].s;
      if (tr[i2_2] < mb)
        dt -= 1 << mb - tr[i2_2]++ - 1;
      else
        ++i2;
    }
    for (; i2 >= 0 && dt; --i2) {
      var i2_3 = t2[i2].s;
      if (tr[i2_3] == mb) {
        --tr[i2_3];
        ++dt;
      }
    }
    mbt = mb;
  }
  return { t: new u8(tr), l: mbt };
};
var ln = function(n, l, d) {
  return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
};
var lc = function(c) {
  var s = c.length;
  while (s && !c[--s])
    ;
  var cl = new u16(++s);
  var cli = 0, cln = c[0], cls = 1;
  var w = function(v) {
    cl[cli++] = v;
  };
  for (var i2 = 1; i2 <= s; ++i2) {
    if (c[i2] == cln && i2 != s)
      ++cls;
    else {
      if (!cln && cls > 2) {
        for (; cls > 138; cls -= 138)
          w(32754);
        if (cls > 2) {
          w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
          cls = 0;
        }
      } else if (cls > 3) {
        w(cln), --cls;
        for (; cls > 6; cls -= 6)
          w(8304);
        if (cls > 2)
          w(cls - 3 << 5 | 8208), cls = 0;
      }
      while (cls--)
        w(cln);
      cls = 1;
      cln = c[i2];
    }
  }
  return { c: cl.subarray(0, cli), n: s };
};
var clen = function(cf, cl) {
  var l = 0;
  for (var i2 = 0; i2 < cl.length; ++i2)
    l += cf[i2] * cl[i2];
  return l;
};
var wfblk = function(out, pos, dat) {
  var s = dat.length;
  var o = shft(pos + 2);
  out[o] = s;
  out[o + 1] = s >> 8;
  out[o + 2] = out[o] ^ 255;
  out[o + 3] = out[o + 1] ^ 255;
  for (var i2 = 0; i2 < s; ++i2)
    out[o + i2 + 4] = dat[i2];
  return (o + 4 + s) * 8;
};
var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
  wbits(out, p++, final);
  ++lf[256];
  var _a2 = hTree(lf, 15), dlt = _a2.t, mlb = _a2.l;
  var _b2 = hTree(df, 15), ddt = _b2.t, mdb = _b2.l;
  var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
  var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
  var lcfreq = new u16(19);
  for (var i2 = 0; i2 < lclt.length; ++i2)
    ++lcfreq[lclt[i2] & 31];
  for (var i2 = 0; i2 < lcdt.length; ++i2)
    ++lcfreq[lcdt[i2] & 31];
  var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
  var nlcc = 19;
  for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
    ;
  var flen = bl + 5 << 3;
  var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
  var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
  if (bs >= 0 && flen <= ftlen && flen <= dtlen)
    return wfblk(out, p, dat.subarray(bs, bs + bl));
  var lm, ll, dm, dl;
  wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
  if (dtlen < ftlen) {
    lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
    var llm = hMap(lct, mlcb, 0);
    wbits(out, p, nlc - 257);
    wbits(out, p + 5, ndc - 1);
    wbits(out, p + 10, nlcc - 4);
    p += 14;
    for (var i2 = 0; i2 < nlcc; ++i2)
      wbits(out, p + 3 * i2, lct[clim[i2]]);
    p += 3 * nlcc;
    var lcts = [lclt, lcdt];
    for (var it = 0; it < 2; ++it) {
      var clct = lcts[it];
      for (var i2 = 0; i2 < clct.length; ++i2) {
        var len = clct[i2] & 31;
        wbits(out, p, llm[len]), p += lct[len];
        if (len > 15)
          wbits(out, p, clct[i2] >> 5 & 127), p += clct[i2] >> 12;
      }
    }
  } else {
    lm = flm, ll = flt, dm = fdm, dl = fdt;
  }
  for (var i2 = 0; i2 < li; ++i2) {
    var sym = syms[i2];
    if (sym > 255) {
      var len = sym >> 18 & 31;
      wbits16(out, p, lm[len + 257]), p += ll[len + 257];
      if (len > 7)
        wbits(out, p, sym >> 23 & 31), p += fleb[len];
      var dst = sym & 31;
      wbits16(out, p, dm[dst]), p += dl[dst];
      if (dst > 3)
        wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
    } else {
      wbits16(out, p, lm[sym]), p += ll[sym];
    }
  }
  wbits16(out, p, lm[256]);
  return p + ll[256];
};
var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
var et = /* @__PURE__ */ new u8(0);
var dflt = function(dat, lvl, plvl, pre, post, st) {
  var s = st.z == null ? dat.length : st.z;
  var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
  var w = o.subarray(pre, o.length - post);
  var lst = st.l;
  var pos = (st.r || 0) & 7, wi = st.w || 0;
  if (lvl) {
    if (pos)
      w[0] = st.r >> 3;
    var opt = deo[lvl - 1];
    var n = opt >> 13, c = opt & 8191;
    var msk_1 = (1 << plvl) - 1;
    var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
    var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
    var hsh = function(i3) {
      return (dat[i3] ^ dat[i3 + 1] << bs1_1 ^ dat[i3 + 2] << bs2_1) & msk_1;
    };
    var syms = new i32(25e3);
    var lf = new u16(288), df = new u16(32);
    var lc_1 = 0, eb = 0, i2 = st.i || 0, li = 0, bs = wi;
    for (; i2 + 2 < s; ++i2) {
      var hv = hsh(i2);
      var imod = i2 & 32767, pimod = head[hv];
      prev[imod] = pimod;
      head[hv] = imod;
      if (wi <= i2) {
        var rem = s - i2;
        if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
          pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i2 - bs, pos);
          li = lc_1 = eb = 0, bs = i2;
          for (var j = 0; j < 286; ++j)
            lf[j] = 0;
          for (var j = 0; j < 30; ++j)
            df[j] = 0;
        }
        var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
        if (rem > 2 && hv == hsh(i2 - dif)) {
          var maxn = Math.min(n, rem) - 1;
          var maxd = Math.min(32767, i2);
          var ml = Math.min(258, rem);
          while (dif <= maxd && --ch_1 && imod != pimod) {
            if (dat[i2 + l] == dat[i2 + l - dif]) {
              var nl = 0;
              for (; nl < ml && dat[i2 + nl] == dat[i2 + nl - dif]; ++nl)
                ;
              if (nl > l) {
                l = nl, d = dif;
                if (nl > maxn)
                  break;
                var mmd = Math.min(dif, nl - 2);
                var md = 0;
                for (var j = 0; j < mmd; ++j) {
                  var ti = i2 - dif + j & 32767;
                  var pti = prev[ti];
                  var cd = ti - pti & 32767;
                  if (cd > md)
                    md = cd, pimod = ti;
                }
              }
            }
            imod = pimod, pimod = prev[imod];
            dif += imod - pimod & 32767;
          }
        }
        if (d) {
          syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
          var lin = revfl[l] & 31, din = revfd[d] & 31;
          eb += fleb[lin] + fdeb[din];
          ++lf[257 + lin];
          ++df[din];
          wi = i2 + l;
          ++lc_1;
        } else {
          syms[li++] = dat[i2];
          ++lf[dat[i2]];
        }
      }
    }
    for (i2 = Math.max(i2, wi); i2 < s; ++i2) {
      syms[li++] = dat[i2];
      ++lf[dat[i2]];
    }
    pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i2 - bs, pos);
    if (!lst) {
      st.r = pos & 7 | w[pos / 8 | 0] << 3;
      pos -= 7;
      st.h = head, st.p = prev, st.i = i2;
    }
  } else {
    var z = Math.max(s, wi + lst);
    for (var i2 = wi; i2 < z; i2 += 65535) {
      var e = i2 + 65535;
      if (e >= s) {
        w[pos / 8 | 0] = lst;
        e = s;
      }
      pos = wfblk(w, pos + 1, dat.subarray(i2, e));
    }
    st.i = s;
  }
  return slc(o, 0, pre + shft(pos) + post);
};
var adler = function() {
  var a = 1, b = 0;
  return {
    p: function(d) {
      var n = a, m = b;
      var l = d.length | 0;
      for (var i2 = 0; i2 != l; ) {
        var e = Math.min(i2 + 2655, l);
        for (; i2 < e; ++i2)
          m += n += d[i2];
        n = (n & 65535) + 15 * (n >> 16), m = (m & 65535) + 15 * (m >> 16);
      }
      a = n, b = m;
    },
    d: function() {
      a %= 65521, b %= 65521;
      return (a & 255) << 24 | (a & 65280) << 8 | (b & 255) << 8 | b >> 8;
    }
  };
};
var dopt = function(dat, opt, pre, post, st) {
  if (!st) {
    st = { l: 1 };
    if (opt.dictionary) {
      var dict = opt.dictionary.subarray(-32768);
      var newDat = new u8(dict.length + dat.length);
      newDat.set(dict);
      newDat.set(dat, dict.length);
      dat = newDat;
      st.w = dict.length;
    }
  }
  return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
};
var wbytes = function(d, b, v) {
  for (; v; ++b)
    d[b] = v, v >>>= 8;
};
var zlh = function(c, o) {
  var lv = o.level, fl2 = lv == 0 ? 0 : lv < 6 ? 1 : lv == 9 ? 3 : 2;
  c[0] = 120, c[1] = fl2 << 6 | (o.dictionary && 32);
  c[1] |= 31 - (c[0] << 8 | c[1]) % 31;
  if (o.dictionary) {
    var h = adler();
    h.p(o.dictionary);
    wbytes(c, 2, h.d());
  }
};
function zlibSync(data, opts) {
  if (!opts)
    opts = {};
  var a = adler();
  a.p(data);
  var d = dopt(data, opts, opts.dictionary ? 6 : 2, 4);
  return zlh(d, opts), wbytes(d, d.length - 4, a.d()), d;
}
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}

// src/core/objects.ts
var identity = {
  learner: "Galpi Student <student@example.invalid>",
  peer: "Galpi Partner <partner@example.invalid>"
};
var numbers = { commit: 1, tree: 2, blob: 3 };
function object(type, bytes, put) {
  const prefix = utf8(type + " " + bytes.length + "\0");
  const id = bytesToHex(sha1(concatBytes(prefix, bytes)));
  put?.(id, type, bytes);
  return id;
}
var blob = (s, put) => object("blob", utf8(s), put);
function treeId(files, put) {
  function visit(rows) {
    const dirs = /* @__PURE__ */ new Map();
    const entries = [];
    for (const [path, body] of rows) {
      const cut = path.indexOf("/");
      if (cut < 0) entries.push({ name: path, item: blob(body, put), dir: false });
      else {
        const key = path.slice(0, cut);
        const group = dirs.get(key) ?? [];
        group.push([path.slice(cut + 1), body]);
        dirs.set(key, group);
      }
    }
    for (const [name, nested] of dirs) entries.push({ name, dir: true, item: visit(nested) });
    const sortKey = (e) => e.name + (e.dir ? "/" : "");
    entries.sort((a, b) => sortBytes(sortKey(a), sortKey(b)));
    const packed = entries.flatMap(({ name, item, dir }) => [
      utf8((dir ? "40000 " : "100644 ") + name + "\0"),
      hexToBytes(item)
    ]);
    return object("tree", concatBytes(...packed), put);
  }
  return visit([...files]);
}
function createCommit(files, parents, message2, by, at, put) {
  const tree = treeId(files, put);
  const stamp = identity[by] + " " + at + " +0000";
  const data = [
    "tree " + tree,
    ...parents.map((id) => "parent " + id),
    "author " + stamp,
    "committer " + stamp,
    "",
    message2,
    ""
  ].join("\n");
  const oid = object("commit", utf8(data), put);
  return { oid, tree, files, parents, message: message2, by, at };
}
function packEntry(type, payload) {
  let n = payload.length;
  const parts = [numbers[type] << 4 | n & 15];
  n = Math.floor(n / 16);
  while (n) {
    parts[parts.length - 1] |= 128;
    parts.push(n & 127);
    n = Math.floor(n / 128);
  }
  return concatBytes(Uint8Array.from(parts), zlibSync(payload, { level: 6 }));
}
function bundleBytes(commits, refs) {
  const byId = /* @__PURE__ */ new Map();
  const emit = (oid, kind, data) => {
    if (!byId.has(oid)) byId.set(oid, packEntry(kind, data));
  };
  for (const c of commits) {
    const stored = createCommit(c.files, c.parents, c.message, c.by, c.at, emit);
    need(stored.oid === c.oid, "커밋을 확인하지 못했습니다.");
  }
  const header = new Uint8Array(12);
  header.set(utf8("PACK"));
  const d = new DataView(header.buffer);
  d.setUint32(4, 2, false);
  d.setUint32(8, byId.size, false);
  const pack = concatBytes(header, ...byId.values());
  const lines2 = ["# v2 git bundle", ...[...refs].map(([k, v]) => v + " " + k), "", ""];
  return concatBytes(utf8(lines2.join("\n")), pack, sha1(pack));
}

// src/core/ignore.ts
function match(pattern, name) {
  let token = 0, i2 = 0, star = -1, mark = -1;
  while (i2 < name.length) {
    if (pattern[token] === name[i2] || pattern[token] === "?") {
      i2++;
      token++;
    } else if (pattern[token] === "*") {
      star = token++;
      mark = i2;
    } else if (star !== -1) {
      i2 = ++mark;
      token = star + 1;
    } else return false;
  }
  while (pattern[token] === "*") token++;
  return token === pattern.length;
}
function matches(pattern, parts) {
  const rules = pattern.split("/");
  let current2 = /* @__PURE__ */ new Set([0]);
  for (const [i2, rule] of rules.entries()) {
    const next = /* @__PURE__ */ new Set();
    for (const pos of current2) {
      if (rule === "**") {
        const first = i2 === rules.length - 1 && i2 > 0 ? pos + 1 : pos;
        for (let j = first; j <= parts.length; j++) next.add(j);
      } else if (pos < parts.length && match(rule, parts[pos])) next.add(pos + 1);
    }
    if (!next.size) return false;
    current2 = next;
  }
  return current2.has(parts.length);
}
function ignored(files, path) {
  const parts = path.split("/");
  for (let end = 1; end <= parts.length; end++) {
    let excluded = false;
    for (let start2 = 0; start2 < end; start2++) {
      const file = [...parts.slice(0, start2), ".gitignore"].join("/");
      const value = files.get(file);
      if (!value) continue;
      for (const line of value.split("\n")) {
        let pattern = line.trimEnd();
        if (!pattern || pattern.startsWith("#")) continue;
        const include = pattern.startsWith("!");
        if (include) pattern = pattern.slice(1);
        if (pattern.endsWith("/")) {
          if (end === parts.length) continue;
          pattern = pattern.slice(0, -1);
        }
        const local = parts.slice(start2, end);
        const hit = pattern.includes("/") ? matches(pattern.replace(/^\//, ""), local) : match(pattern, local.at(-1));
        if (hit) excluded = !include;
      }
    }
    if (excluded) return true;
  }
  return false;
}

// src/core/repository.ts
function newRepo(initialized = true, remote2 = false) {
  return {
    initialized,
    branch: "main",
    head: "",
    branches: /* @__PURE__ */ new Map(),
    tags: /* @__PURE__ */ new Map(),
    index: /* @__PURE__ */ new Map(),
    work: /* @__PURE__ */ new Map(),
    commits: /* @__PURE__ */ new Map(),
    merging: null,
    remote: remote2,
    peer: /* @__PURE__ */ new Map(),
    tracking: /* @__PURE__ */ new Map(),
    upstream: /* @__PURE__ */ new Map()
  };
}
var initial = /* @__PURE__ */ new Map();
var tip = (r, id = r.head) => r.commits.get(id);
var snapshot = (r, id = r.head) => tip(r, id)?.files ?? initial;
var ready = (r) => !!r.merging || !same(snapshot(r), r.index);
var short = (id) => id.slice(0, 7);
var ref = (r) => r.branch ?? short(r.head);
var unmerged = (r) => r.merging?.conflicts.size ?? 0;
function change(r, name, value) {
  const path = pathOf(name);
  if (value === null) need(r.work.has(path), "삭제할 파일이 없습니다.");
  const work = new Map(r.work);
  apply(work, path, value === null ? void 0 : content(value));
  checkFiles(work);
  r.work = work;
}
function addCommit(r, files, parents, subject, by = "learner") {
  need(
    r.commits.size < limits.commits,
    "커밋 100개를 채웠습니다. 번들이나 백업을 저장한 뒤 새로 시작하세요."
  );
  checkFiles(files);
  const at = 1735689600 + r.commits.size * 60;
  const item = createCommit(files, parents, message(subject), by, at);
  r.commits = new Map(r.commits).set(item.oid, item);
  return item.oid;
}
function advance(r, id) {
  need(r.commits.has(id), "커밋을 찾지 못했습니다.");
  r.head = id;
  if (r.branch) r.branches = new Map(r.branches).set(r.branch, id);
}
function commit(r, text2, amend2 = false) {
  need(!unmerged(r), "정리가 끝나지 않은 충돌이 있습니다.", "수정한 파일을 git add로 등록하세요.");
  if (amend2) need(!r.merging && r.head, "진행 중인 병합을 마치고 커밋이 있는 곳에서 수정하세요.");
  need(ready(r) || amend2, "커밋할 변경이 없습니다.", "먼저 파일을 바꾸고 git add 파일로 등록하세요.");
  const parents = amend2 ? tip(r).parents : r.merging ? [r.head, r.merging.other] : r.head ? [r.head] : [];
  advance(r, addCommit(r, r.index, parents, text2));
  r.merging = null;
}
function ancestry(r, ...ids) {
  const seen = /* @__PURE__ */ new Set(), stack = ids.filter(Boolean);
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    const c = tip(r, id);
    need(c, "연결된 커밋을 찾지 못했습니다.");
    seen.add(id);
    stack.push(...c.parents);
  }
  return seen;
}
var ancestor = (r, base, end) => !base || ancestry(r, end).has(base);
function divergence(r, local, other) {
  const left = ancestry(r, local), right = ancestry(r, other);
  return {
    ahead: [...left].filter((n) => !right.has(n)).length,
    behind: [...right].filter((n) => !left.has(n)).length
  };
}
function bases(r, a, b) {
  const left = ancestry(r, a), right = ancestry(r, b);
  const common = [...left].filter((item) => right.has(item));
  return common.filter((k) => !common.some((m) => k !== m && ancestor(r, k, m)));
}
function localIds(r) {
  return [r.head, ...r.branches.values(), ...r.tags.values(), ...r.tracking.values()].filter(Boolean);
}
function reachable(r, ids = localIds(r)) {
  const active = ancestry(r, ...ids);
  return [...r.commits.values()].reverse().filter((c) => active.has(c.oid));
}
function names(r, id) {
  return [
    ...id === r.head ? ["HEAD"] : [],
    ...[...r.branches].filter(([, oid]) => id === oid).map(([k]) => k),
    ...[...r.tags].filter(([, oid]) => id === oid).map(([k]) => "tag: " + k),
    ...[...r.tracking].filter(([, oid]) => id === oid).map(([k]) => "origin/" + k)
  ];
}
function resolve(r, token = "HEAD") {
  const part = token.match(/^([^~^]+)((?:[~^][0-9]{0,3})*)$/);
  need(part && part[2].length <= 40, "커밋 이름이나 참조의 형식을 확인하세요.", "예시 HEAD~1, main, HEAD^2");
  const key = part[1];
  let id = key === "HEAD" ? r.head : key.startsWith("origin/") ? r.tracking.get(key.slice(7)) : r.branches.get(key) ?? r.tags.get(key);
  if (!id && /^[a-f0-9]{4,40}$/.test(key)) {
    const visible = ancestry(r, ...localIds(r));
    const matches2 = [...visible].filter((c) => c.startsWith(key));
    need(matches2.length < 2, "같은 글자로 시작하는 커밋이 있습니다. ID를 더 길게 쓰세요.");
    id = matches2[0];
  }
  need(
    id && r.commits.has(id),
    "해당 커밋이나 브랜치를 찾지 못했습니다.",
    "git branch -a 또는 git log --oneline --all 로 이름을 확인하세요."
  );
  let current2 = id;
  for (const step of part[2].match(/[~^]\d*/g) ?? []) {
    const n = step.length === 1 ? 1 : Number(step.slice(1));
    if (n === 0) continue;
    for (let i2 = 0; i2 < (step[0] === "~" ? n : 1); i2++) {
      const earlier = tip(r, current2)?.parents[step[0] === "^" ? n - 1 : 0];
      need(earlier, "해당 순서의 부모 커밋이 없습니다.");
      current2 = earlier;
    }
  }
  return current2;
}
function fileState(r, path) {
  const before = snapshot(r).get(path), stage2 = r.index.get(path), work = r.work.get(path);
  const clash2 = r.merging?.conflicts.get(path);
  const outside = stage2 === void 0 && work !== void 0;
  const hidden = !clash2 && outside && ignored(r.work, path);
  const x2 = code(before, stage2);
  const y = outside ? hidden ? "!" : "?" : code(stage2, work);
  const mark = clash2?.mark ?? (outside && x2 === " " ? y + y : x2 + (outside ? " " : y));
  return {
    path,
    x: x2,
    y,
    mark,
    clash: clash2,
    staged: !clash2 && x2 !== " ",
    pending: !!clash2 || !hidden && y !== " ",
    hidden,
    plain: !clash2 && mark === "  "
  };
}
function states(r) {
  const todo = new Map([...r.merging?.conflicts.keys() ?? []].map((n) => [n, ""]));
  return paths(snapshot(r), r.index, r.work, todo).map((k) => fileState(r, k));
}
var changes = (r) => states(r).filter((s) => !s.plain && (!s.hidden || s.staged));
function statusLines(r, showIgnored = false) {
  const items = states(r).filter((s) => !s.plain && (!s.hidden || showIgnored || s.staged));
  return items.flatMap((s) => {
    const row2 = [s.mark + " " + s.path];
    if (s.x === "D" && !s.clash && (s.y === "?" || s.y === "!" && showIgnored))
      row2.push(s.y.repeat(2) + " " + s.path);
    return row2;
  });
}
function requireBase(r) {
  need(!r.merging, "먼저 진행 중인 병합을 마치거나 취소하세요.", "git status 또는 git merge --abort");
  need(
    !ready(r) && states(r).every((s) => s.plain || s.y === "?" || s.hidden),
    "이 연습에서는 추적 중인 파일의 변경을 먼저 정리합니다.",
    "git status 로 확인하고 필요한 변경을 커밋하세요."
  );
}
function carryFiles(r, files) {
  const work = new Map(files);
  for (const [name, data] of r.work) {
    if (r.index.has(name)) continue;
    need(!work.has(name), "추적하지 않는 파일과 이름이 겹칩니다. 별도 파일로 저장한 뒤 다시 시도하세요.");
    work.set(name, data);
  }
  checkFiles(work);
  return work;
}
function moveTo(r, id, branch2) {
  const tree = snapshot(r, id);
  const sameTree = same(tree, snapshot(r));
  need(!r.merging, "진행 중인 병합을 먼저 마치세요.");
  if (!sameTree) {
    requireBase(r);
    r.work = carryFiles(r, tree);
    r.index = tree;
  }
  r.branch = branch2;
  advance(r, id);
}
function createRef(r, name, id, kind) {
  const key = refName(name);
  const existing = kind === "branch" ? r.branches : r.tags;
  need(!r.tags.has(key) && !r.branches.has(key), "이미 같은 이름의 브랜치나 태그가 있습니다.");
  assertRefFree(existing, key);
  const next = new Map(existing).set(key, id);
  if (kind === "branch") r.branches = next;
  else r.tags = next;
}
function exportRefs(r) {
  const refs = /* @__PURE__ */ new Map();
  if (r.head) refs.set("HEAD", r.head);
  for (const [key, id] of [...r.branches].sort(([a], [b]) => compare(a, b)))
    refs.set("refs/heads/" + key, id);
  for (const [key, id] of [...r.tags].sort(([a], [b]) => compare(a, b))) refs.set("refs/tags/" + key, id);
  return refs;
}
function bundle(r) {
  need(
    r.head && r.branch,
    "먼저 브랜치에서 커밋을 만드세요.",
    "분리된 HEAD에서는 git switch -c 보관할이름 으로 브랜치를 만드세요."
  );
  const refs = exportRefs(r);
  return bundleBytes(reachable(r, [...refs.values()]), refs);
}

// src/core/parser.ts
function parse(input) {
  need(
    input.length <= 280 && safeText(input) && !/[\n\u2028\u2029]/.test(input),
    "한 번에 한 줄, 280자 이내로 입력하세요."
  );
  const parts = [];
  let word = "", quote = "", present = false;
  function flush() {
    if (present) parts.push(word.normalize("NFC"));
    word = "";
    present = false;
  }
  for (const c of input.trim()) {
    if (quote) {
      if (c === quote) quote = "";
      else word += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      present = true;
    } else if (/\s/.test(c)) flush();
    else {
      need(
        !/[$;&|<>`\\]/.test(c),
        "실습창은 셸 문법을 처리하지 않습니다.",
        "명령을 하나씩 입력하세요. 커밋 설명에는 따옴표를 사용하세요."
      );
      word += c;
      present = true;
    }
  }
  need(!quote, "따옴표를 닫아 주세요.");
  flush();
  need(parts.length <= 44, "인수가 너무 많습니다.");
  need(parts[0] === "git" && parts[1], "git으로 시작하는 명령을 입력하세요.", "git status");
  return { command: parts[1], args: parts.slice(2) };
}
function argumentsOf(args, flags, params = []) {
  const options2 = /* @__PURE__ */ new Map();
  const names2 = [];
  let plain = false;
  for (let i2 = 0; i2 < args.length; i2++) {
    const input = args[i2];
    if (plain || !input.startsWith("-")) {
      names2.push(input);
      continue;
    }
    if (input === "--") {
      plain = true;
      continue;
    }
    const pos = input.indexOf("=");
    const key = pos > 1 ? input.slice(0, pos) : input;
    need(
      flags.includes(key) || params.includes(key),
      "이 연습에서 지원하지 않는 옵션입니다. " + key,
      "명령 목록에서 가능한 조합을 볼 수 있습니다."
    );
    need(!options2.has(key), "옵션을 한 번씩만 사용하세요.");
    if (flags.includes(key)) {
      need(pos < 0, "이 옵션에는 값을 붙이지 않습니다.");
      options2.set(key, "");
    } else {
      const value = pos > 1 ? input.slice(pos + 1) : args[++i2];
      need(value !== void 0 && value.trim(), "옵션 뒤에 값이 필요합니다. " + key);
      options2.set(key, value);
    }
  }
  return { names: names2, options: options2, has: (...keys) => keys.some((k) => options2.has(k)) };
}
function count(args, min, max, example) {
  need(
    args.length >= min && args.length <= max && args.every(Boolean),
    "명령에 필요한 값을 확인하세요.",
    example
  );
}

// src/core/local.ts
function selectPaths(all, tokens) {
  need(tokens.length, "대상 파일을 지정하세요.", "모두 고르려면 점(.)을 사용할 수 있습니다.");
  const list = /* @__PURE__ */ new Set();
  for (const token of tokens) {
    if (token === "." || token === "./") {
      for (const k of all) list.add(k);
      continue;
    }
    const name = pathOf(token.replace(/^\.\//, "").replace(/\/$/, ""));
    const matching = all.filter((s) => s === name || s.startsWith(name + "/"));
    need(matching.length, "경로를 찾을 수 없습니다. " + name, "git status 로 파일 이름을 확인하세요.");
    for (const path of matching) list.add(path);
  }
  return [...list];
}
function during(r) {
  return new Map([...r.merging?.conflicts.keys() ?? []].map((n) => [n, ""]));
}
function finish(r, path) {
  if (r.merging?.conflicts.has(path)) {
    const conflicts = new Map(r.merging.conflicts);
    conflicts.delete(path);
    r.merging = { ...r.merging, conflicts };
  }
}
function stage(r, tokens, update = false) {
  const available = paths(r.work, r.index, during(r));
  const names2 = selectPaths(available, tokens);
  const index2 = new Map(r.index);
  for (const name of names2) {
    const value = r.work.get(name);
    const clash2 = r.merging?.conflicts.has(name);
    if (!index2.has(name) && !clash2) {
      if (update) continue;
      if (ignored(r.work, name)) {
        need(
          !tokens.some((t) => t.replace(/^\.\//, "") === name),
          "제외 규칙과 일치하는 파일입니다. " + name,
          ".gitignore를 확인하세요."
        );
        continue;
      }
    }
    if (clash2)
      need(
        !value || !/^(<<<<<<< |>>>>>>> |=======$)/m.test(value),
        "충돌 표시가 남아 있습니다.",
        "현재 쪽과 병합할 쪽을 비교하고 최종 내용만 저장하세요."
      );
    finish(r, name);
    apply(index2, name, value);
  }
  checkFiles(index2);
  r.index = index2;
  return names2;
}
function restore(r, tokens, opts) {
  const { staged, worktree, side } = opts;
  need(!side || !staged && !opts.source, "충돌할 때 --ours 또는 --theirs는 작업 파일에만 적용하세요.");
  if (staged && !opts.source) need(r.head, "첫 커밋 전에는 git rm --cached 파일로 등록을 해제하세요.");
  const source = opts.source ?? (staged ? snapshot(r) : r.index);
  const chosen = selectPaths(paths(source, r.index, during(r)), tokens);
  const index2 = new Map(r.index), work = new Map(r.work);
  for (const name of chosen) {
    const clash2 = r.merging?.conflicts.get(name);
    if (clash2 && !side && !staged && !opts.source)
      need(false, "병합할 내용이 남은 파일입니다.", "--ours 또는 --theirs로 가져오거나 직접 편집하세요.");
    if (side) need(clash2 && clash2[side] !== void 0, "이 파일에 선택한 쪽의 충돌 내용이 없습니다.");
    const value = side ? clash2?.[side] : source.get(name);
    if (staged) {
      finish(r, name);
      apply(index2, name, value);
    }
    if (worktree) apply(work, name, value);
  }
  checkFiles(index2);
  checkFiles(work);
  r.index = index2;
  r.work = work;
}
function rm(r, tokens, cached, recursive = false) {
  const all = paths(r.index, during(r));
  const names2 = selectPaths(all, tokens);
  need(
    recursive || tokens.every((t) => all.includes(t.replace(/^\.\//, ""))),
    "폴더 전체를 삭제할 때는 -r 옵션이 필요합니다.",
    "먼저 git ls-files 로 대상 파일을 확인하세요."
  );
  const index2 = new Map(r.index), work = new Map(r.work);
  for (const name of names2) {
    const w = work.get(name), i2 = index2.get(name), h = snapshot(r).get(name);
    const conflict = r.merging?.conflicts.has(name);
    need(
      conflict || (cached ? i2 === w || i2 === h : i2 === h && (w === void 0 || w === i2)),
      "아직 기록하지 않은 변경이 있습니다.",
      "변경을 확인한 뒤 먼저 커밋하거나 등록을 취소하세요."
    );
    finish(r, name);
    index2.delete(name);
    if (!cached) work.delete(name);
  }
  r.index = index2;
  r.work = work;
}
function rename(r, src, dst) {
  const a = pathOf(src), b = pathOf(dst);
  need(
    r.work.has(a) && r.index.has(a) && !r.work.has(b) && !r.index.has(b) && !r.merging?.conflicts.has(b),
    "추적하는 파일 하나와 사용하지 않는 새 이름을 입력하세요."
  );
  const index2 = new Map(r.index), work = new Map(r.work), value = work.get(a);
  index2.delete(a);
  work.delete(a);
  index2.set(b, r.index.get(a));
  work.set(b, value);
  checkFiles(index2);
  checkFiles(work);
  r.index = index2;
  r.work = work;
}

// node_modules/node-diff3/dist/js/diff3.mjs
function LCS(buffer1, buffer2) {
  let prefixEnd = { buffer1index: -1, buffer2index: -1, chain: null };
  const maxPrefix = Math.min(buffer1.length, buffer2.length);
  for (let p = 0; p < maxPrefix && buffer1[p] === buffer2[p]; p++) {
    prefixEnd = { buffer1index: p, buffer2index: p, chain: prefixEnd };
  }
  const prefixLength = prefixEnd.buffer1index + 1;
  const SMALL_CLASS = 16;
  const equivalenceClasses = /* @__PURE__ */ new Map();
  const largeClasses = [];
  for (let j = prefixLength; j < buffer2.length; j++) {
    const item = buffer2[j];
    const indices = equivalenceClasses.get(item);
    if (indices) {
      indices.push(j);
      if (indices.length === SMALL_CLASS + 1) {
        largeClasses.push(indices);
      }
    } else {
      equivalenceClasses.set(item, [j]);
    }
  }
  const taken = new Uint8Array(buffer2.length);
  const slotOf = new Int32Array(buffer2.length).fill(-1);
  const slotStart = /* @__PURE__ */ new Map();
  let slotCount = 0;
  for (const indices of largeClasses) {
    slotStart.set(indices, slotCount);
    for (let k = 0; k < indices.length; k++) {
      slotOf[indices[k]] = slotCount + k;
    }
    slotCount += indices.length;
  }
  let size2 = 1;
  while (size2 < slotCount)
    size2 <<= 1;
  const free = new Int32Array(2 * size2);
  free.fill(1, size2, size2 + slotCount);
  for (let k = size2 - 1; k > 0; k--) {
    free[k] = free[2 * k] + free[2 * k + 1];
  }
  function nextFreeSlot(slot) {
    if (slot >= slotCount)
      return -1;
    let k = slot + size2;
    while (free[k] === 0) {
      while (k & 1)
        k >>= 1;
      if (k === 0)
        return -1;
      k++;
    }
    while (k < size2) {
      k = free[2 * k] ? 2 * k : 2 * k + 1;
    }
    return k - size2;
  }
  function setTaken(j, isTaken) {
    taken[j] = isTaken ? 1 : 0;
    const slot = slotOf[j];
    if (slot < 0)
      return;
    const delta = isTaken ? -1 : 1;
    for (let k = slot + size2; k > 0; k >>= 1) {
      free[k] += delta;
    }
  }
  function setCandidate(r, c) {
    const old = candidates[r];
    if (old === c)
      return;
    if (old)
      setTaken(old.buffer2index, false);
    setTaken(c.buffer2index, true);
    candidates[r] = c;
  }
  const candidates = [prefixEnd];
  for (let i2 = prefixLength; i2 < buffer1.length; i2++) {
    const item = buffer1[i2];
    const indices = equivalenceClasses.get(item);
    if (!indices)
      continue;
    const start2 = indices.length > SMALL_CLASS ? slotStart.get(indices) : -1;
    let r = 0;
    let c = candidates[0];
    let k = 0;
    while (true) {
      const after = candidates[r].buffer2index;
      let lo = k;
      let hi = indices.length;
      while (lo < hi) {
        const mid = lo + hi >>> 1;
        if (indices[mid] <= after) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }
      if (start2 < 0) {
        while (lo < indices.length && taken[indices[lo]])
          lo++;
        if (lo === indices.length)
          break;
        k = lo;
      } else {
        const slot = nextFreeSlot(start2 + lo);
        if (slot === -1 || slot >= start2 + indices.length)
          break;
        k = slot - start2;
      }
      const j = indices[k];
      lo = r + 1;
      hi = candidates.length;
      while (lo < hi) {
        const mid = lo + hi >>> 1;
        if (candidates[mid].buffer2index < j) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }
      const s = lo - 1;
      const newCandidate = { buffer1index: i2, buffer2index: j, chain: candidates[s] };
      setCandidate(r, c);
      r = s + 1;
      c = newCandidate;
      if (r === candidates.length) {
        break;
      }
      k++;
    }
    setCandidate(r, c);
  }
  return candidates[candidates.length - 1];
}
function diffComm(buffer1, buffer2) {
  const lcs = LCS(buffer1, buffer2);
  const result = [];
  let tail1 = buffer1.length;
  let tail2 = buffer2.length;
  let common = { common: [] };
  function processCommon() {
    if (common.common.length) {
      common.common.reverse();
      result.push(common);
      common = { common: [] };
    }
  }
  for (let candidate = lcs; candidate !== null; candidate = candidate.chain) {
    const different = { buffer1: [], buffer2: [] };
    while (--tail1 > candidate.buffer1index) {
      different.buffer1.push(buffer1[tail1]);
    }
    while (--tail2 > candidate.buffer2index) {
      different.buffer2.push(buffer2[tail2]);
    }
    if (different.buffer1.length || different.buffer2.length) {
      processCommon();
      different.buffer1.reverse();
      different.buffer2.reverse();
      result.push(different);
    }
    if (tail1 >= 0) {
      common.common.push(buffer1[tail1]);
    }
  }
  processCommon();
  result.reverse();
  return result;
}
function diffIndices(buffer1, buffer2) {
  const lcs = LCS(buffer1, buffer2);
  const result = [];
  let tail1 = buffer1.length;
  let tail2 = buffer2.length;
  for (let candidate = lcs; candidate !== null; candidate = candidate.chain) {
    const mismatchLength1 = tail1 - candidate.buffer1index - 1;
    const mismatchLength2 = tail2 - candidate.buffer2index - 1;
    tail1 = candidate.buffer1index;
    tail2 = candidate.buffer2index;
    if (mismatchLength1 || mismatchLength2) {
      result.push({
        buffer1: [tail1 + 1, mismatchLength1],
        buffer1Content: buffer1.slice(tail1 + 1, tail1 + 1 + mismatchLength1),
        buffer2: [tail2 + 1, mismatchLength2],
        buffer2Content: buffer2.slice(tail2 + 1, tail2 + 1 + mismatchLength2)
      });
    }
  }
  result.reverse();
  return result;
}
function diff3MergeRegions(a, o, b) {
  const hunks = [];
  function addHunk(h, ab) {
    hunks.push({
      ab,
      oStart: h.buffer1[0],
      oLength: h.buffer1[1],
      abStart: h.buffer2[0],
      abLength: h.buffer2[1]
    });
  }
  diffIndices(o, a).forEach((item) => addHunk(item, "a"));
  diffIndices(o, b).forEach((item) => addHunk(item, "b"));
  hunks.sort((x2, y) => x2.oStart - y.oStart);
  const results = [];
  let currOffset = 0;
  function advanceTo(endOffset) {
    if (endOffset > currOffset) {
      results.push({
        stable: true,
        buffer: "o",
        bufferStart: currOffset,
        bufferLength: endOffset - currOffset,
        bufferContent: o.slice(currOffset, endOffset)
      });
      currOffset = endOffset;
    }
  }
  let hunkIndex = 0;
  while (hunkIndex < hunks.length) {
    const hunk = hunks[hunkIndex++];
    const regionStart = hunk.oStart;
    let regionEnd = hunk.oStart + hunk.oLength;
    const regionHunks = [hunk];
    advanceTo(regionStart);
    while (hunkIndex < hunks.length) {
      const nextHunk = hunks[hunkIndex];
      const nextHunkStart = nextHunk.oStart;
      if (nextHunkStart > regionEnd)
        break;
      regionEnd = Math.max(regionEnd, nextHunkStart + nextHunk.oLength);
      regionHunks.push(nextHunk);
      hunkIndex++;
    }
    if (regionHunks.length === 1) {
      if (hunk.abLength > 0) {
        const buffer = hunk.ab === "a" ? a : b;
        results.push({
          stable: true,
          buffer: hunk.ab,
          bufferStart: hunk.abStart,
          bufferLength: hunk.abLength,
          bufferContent: buffer.slice(hunk.abStart, hunk.abStart + hunk.abLength)
        });
      }
    } else {
      const bounds = {
        a: [a.length, -1, o.length, -1],
        b: [b.length, -1, o.length, -1]
      };
      for (const regionHunk of regionHunks) {
        const oStart = regionHunk.oStart;
        const oEnd = oStart + regionHunk.oLength;
        const abStart = regionHunk.abStart;
        const abEnd = abStart + regionHunk.abLength;
        const bound = bounds[regionHunk.ab];
        bound[0] = Math.min(abStart, bound[0]);
        bound[1] = Math.max(abEnd, bound[1]);
        bound[2] = Math.min(oStart, bound[2]);
        bound[3] = Math.max(oEnd, bound[3]);
      }
      const aStart = bounds.a[0] + (regionStart - bounds.a[2]);
      const aEnd = bounds.a[1] + (regionEnd - bounds.a[3]);
      const bStart = bounds.b[0] + (regionStart - bounds.b[2]);
      const bEnd = bounds.b[1] + (regionEnd - bounds.b[3]);
      results.push({
        stable: false,
        aStart,
        aLength: aEnd - aStart,
        aContent: a.slice(aStart, aEnd),
        oStart: regionStart,
        oLength: regionEnd - regionStart,
        oContent: o.slice(regionStart, regionEnd),
        bStart,
        bLength: bEnd - bStart,
        bContent: b.slice(bStart, bEnd)
      });
    }
    currOffset = regionEnd;
  }
  advanceTo(o.length);
  return results;
}
function pushAll(target, items) {
  for (const item of items) {
    target.push(item);
  }
}
function toArray(buffer, separator) {
  return typeof buffer === "string" ? buffer.split(separator) : buffer;
}
function diff3Merge(a, o, b, options2) {
  const defaults = {
    excludeFalseConflicts: true,
    stringSeparator: /\s+/
  };
  const opts = { ...defaults, ...options2 };
  const regions = diff3MergeRegions(toArray(a, opts.stringSeparator), toArray(o, opts.stringSeparator), toArray(b, opts.stringSeparator));
  const results = [];
  let okBuffer = [];
  function flushOk() {
    if (okBuffer.length) {
      results.push({ ok: okBuffer });
    }
    okBuffer = [];
  }
  function isFalseConflict(a2, b2) {
    if (a2.length !== b2.length)
      return false;
    for (let i2 = 0; i2 < a2.length; i2++) {
      if (a2[i2] !== b2[i2])
        return false;
    }
    return true;
  }
  regions.forEach((region) => {
    if (region.stable) {
      pushAll(okBuffer, region.bufferContent);
    } else {
      if (opts.excludeFalseConflicts && isFalseConflict(region.aContent, region.bContent)) {
        pushAll(okBuffer, region.aContent);
      } else {
        flushOk();
        results.push({
          conflict: {
            a: region.aContent,
            aIndex: region.aStart,
            o: region.oContent,
            oIndex: region.oStart,
            b: region.bContent,
            bIndex: region.bStart
          }
        });
      }
    }
  });
  flushOk();
  return results;
}

// src/core/diff.ts
var lines = (s) => s.match(/[^\n]*\n|[^\n]+$/g) ?? [];
function diffRows(before, after) {
  const rows = [];
  let a = 0, b = 0;
  for (const group of diffComm(lines(before), lines(after))) {
    if (group.common) {
      for (const value of group.common) rows.push({ side: "both", left: ++a, right: ++b, value });
    } else {
      for (const value of group.buffer1) rows.push({ side: "remove", left: ++a, right: 0, value });
      for (const value of group.buffer2) rows.push({ side: "insert", left: 0, right: ++b, value });
    }
  }
  return rows;
}
function diffText(a, b, files = paths(a, b)) {
  const out = [];
  for (const k of files) {
    const old = a.get(k), next = b.get(k);
    if (old === next) continue;
    out.push(
      "--- " + (old === void 0 ? "/dev/null" : "a/" + k),
      "+++ " + (next === void 0 ? "/dev/null" : "b/" + k)
    );
    for (const row2 of diffRows(old ?? "", next ?? "")) {
      const sign = row2.side === "insert" ? "+" : row2.side === "remove" ? "-" : " ";
      out.push(sign + row2.value.replace(/\n$/, ""));
      if (!row2.value.endsWith("\n")) out.push("\\ No newline at end of file");
    }
  }
  return out.join("\n");
}
var block = (items) => items.length && items.at(-1)?.endsWith("\n") === false ? items.join("") + "\n" : items.join("");
function reconcile(base, ours, theirs, label2) {
  const index2 = /* @__PURE__ */ new Map(), work = /* @__PURE__ */ new Map(), conflicts = /* @__PURE__ */ new Map();
  for (const path of paths(base, ours, theirs)) {
    const a = ours.get(path), b = theirs.get(path), o = base.get(path);
    let value;
    if (a === b || b === o) value = a;
    else if (a === o) value = b;
    else if (a === void 0 || b === void 0) {
      value = a ?? b;
      conflicts.set(path, { ours: a, theirs: b, base: o, mark: a === void 0 ? "DU" : "UD" });
    } else {
      const result = [];
      if (o === void 0) {
        conflicts.set(path, { ours: a, theirs: b, base: o, mark: "AA" });
        result.push("<<<<<<< HEAD\n", block([a]), "=======\n", block([b]), ">>>>>>> " + label2 + "\n");
      } else
        for (const chunk of diff3Merge(lines(a), lines(o), lines(b))) {
          if (chunk.ok) result.push(chunk.ok.join(""));
          else {
            conflicts.set(path, { ours: a, theirs: b, base: o, mark: "UU" });
            result.push(
              "<<<<<<< HEAD\n",
              block(chunk.conflict.a),
              "=======\n",
              block(chunk.conflict.b),
              ">>>>>>> " + label2 + "\n"
            );
          }
        }
      value = result.join("");
    }
    if (!conflicts.has(path)) apply(index2, path, value);
    apply(work, path, value);
  }
  checkFiles(work);
  return { index: index2, work, conflicts };
}
function integrate(r, label2, mode = "auto") {
  requireBase(r);
  const other = resolve(r, label2);
  need(r.head, "먼저 첫 커밋을 만들어 주세요.");
  const common = bases(r, r.head, other);
  need(
    common.length === 1,
    common.length ? "공통 조상이 여럿인 교차 병합은 이 연습에서 지원하지 않습니다." : "공통 조상을 찾지 못했습니다."
  );
  const base = common[0];
  if (base === other) return "현재 브랜치가 이미 이 커밋을 포함합니다.";
  if (base === r.head && mode !== "merge") {
    const files = snapshot(r, other);
    r.work = carryFiles(r, files);
    r.index = files;
    advance(r, other);
    return "Fast-forward · 기존 이력을 따라 브랜치 포인터가 이동했습니다.";
  }
  need(
    mode !== "ff",
    "두 이력이 갈라져 빨리 감을 수 없습니다.",
    "git log --all --oneline 으로 갈림길을 보고 git merge " + label2 + " 명령으로 합치세요."
  );
  const merged = reconcile(snapshot(r, base), snapshot(r), snapshot(r, other), label2);
  const prior = r.work;
  r.work = carryFiles(r, merged.work);
  r.index = merged.index;
  r.merging = { name: label2, other, prior, conflicts: merged.conflicts };
  if (merged.conflicts.size)
    return "병합을 멈췄습니다. " + [...merged.conflicts.keys()].join(", ") + " 에 충돌이 있습니다.\n남길 내용을 직접 편집하고 git add로 등록한 뒤 커밋하세요.";
  commit(r, "Merge " + label2);
  return "수정 내용을 합쳤습니다. 부모가 두 개인 병합 커밋을 만들었습니다.";
}
function abort(r) {
  need(r.merging, "진행 중인 병합이 없습니다.");
  const work = new Map(r.merging.prior);
  for (const [path, value] of r.work) {
    if (!r.index.has(path) && !r.merging.conflicts.has(path) && !work.has(path)) work.set(path, value);
  }
  checkFiles(work);
  r.index = snapshot(r);
  r.work = work;
  r.merging = null;
}
function revert(r, label2) {
  requireBase(r);
  need(r.head, "되돌릴 이력이 없습니다.");
  const id = resolve(r, label2);
  const target = tip(r, id);
  need(target.parents.length <= 1, "여기서는 부모가 하나 이하인 커밋만 되돌릴 수 있습니다.");
  const before = target.parents.length ? snapshot(r, target.parents[0]) : /* @__PURE__ */ new Map();
  const result = reconcile(target.files, snapshot(r), before, "revert");
  need(
    !result.conflicts.size,
    "되돌리는 과정에 충돌이 예상됩니다.",
    "이 연습에서는 겹치지 않는 변경만 되돌립니다."
  );
  r.work = carryFiles(r, result.work);
  r.index = result.index;
  commit(r, 'Revert "' + target.message.slice(0, 145).replace(/[\uD800-\uDBFF]$/, "") + '"');
}

// src/core/remote.ts
function remote(r, token = "origin") {
  need(token === "origin", "실습용 원격 이름은 origin입니다.", "주소나 계정 정보를 입력하지 마세요.");
  need(r.remote, "아직 실습용 원격 저장소가 없습니다.", "원격 수업이나 자유 실습에서 연습하세요.");
}
function peerEdit(r, line, path, body, subject) {
  remote(r);
  const branch2 = refName(line), files = /* @__PURE__ */ new Map();
  const parent = r.peer.get(branch2);
  if (!parent) assertRefFree(r.peer, branch2);
  else for (const [k2, v] of snapshot(r, parent)) files.set(k2, v);
  const k = pathOf(path), s = content(body);
  need(files.get(k) !== s, "동료 저장소에도 같은 내용이 있습니다. 다른 문장을 적어 보세요.");
  files.set(k, s);
  checkFiles(files);
  const id = addCommit(r, files, parent ? [parent] : [], message(subject), "peer");
  r.peer = new Map(r.peer).set(branch2, id);
  return "가상 동료가 origin의 " + branch2 + "에 커밋을 올렸습니다. 내 작업 공간과 추적 참조는 그대로입니다.";
}
function fetch(r, branch2) {
  remote(r);
  if (branch2) need(r.peer.has(branch2), "가상 원격 저장소에 해당 브랜치가 없습니다.");
  const log = [];
  const tracking = new Map(r.tracking);
  for (const [key, id] of r.peer) {
    if (branch2 && key !== branch2) continue;
    const before = tracking.get(key);
    if (before === id) continue;
    log.push((before ? short(before) + ".." + short(id) : "[새 브랜치]") + " " + key + " → origin/" + key);
    tracking.set(key, id);
  }
  r.tracking = tracking;
  return log.length ? log.join("\n") + "\n로컬 브랜치와 작업 파일은 그대로입니다." : "원격에서 새로 가져올 내용이 없습니다.";
}
function connectClone(r) {
  remote(r);
  need(!r.initialized, "이미 실습 저장소가 있습니다. 기존 연습을 덮어쓰지 않습니다.");
  need(r.peer.has("main"), "가상 원격의 main 브랜치가 비어 있습니다.");
  r.initialized = true;
  fetch(r);
  const id = resolve(r, "origin/main");
  createRef(r, "main", id, "branch");
  moveTo(r, id, "main");
  r.upstream = /* @__PURE__ */ new Map([["main", "main"]]);
}
function push(r, branch2, setUpstream) {
  remote(r);
  const local = branch2 === "HEAD" ? r.branch : branch2 || r.branch;
  need(local !== null && r.branches.has(local), "올릴 로컬 브랜치를 확인하세요.");
  const id = r.branches.get(local);
  if (!branch2)
    need(r.upstream.get(local) === local, "아직 연결한 업스트림이 없습니다.", "git push -u origin " + local);
  const target = r.peer.get(local);
  if (!target) assertRefFree(r.peer, local);
  need(
    !target || ancestor(r, target, id),
    "거절됨 · 원격에 내 브랜치가 포함하지 않은 커밋이 있습니다.",
    "git fetch origin 으로 확인한 뒤, 해당 브랜치에서 git merge origin/" + local + " 로 합치세요."
  );
  r.peer = new Map(r.peer).set(local, id);
  r.tracking = new Map(r.tracking).set(local, id);
  if (setUpstream) r.upstream = new Map(r.upstream).set(local, local);
  return (target === id ? "이미 최신 상태입니다." : local + " → origin/" + local + "  " + short(id)) + (setUpstream ? "\n업스트림을 origin/" + local + "에 연결했습니다." : "");
}
function pull(r, token, ffOnly) {
  remote(r);
  need(r.branch && !r.merging, "일반 브랜치에서 진행 중인 병합을 마친 뒤 사용하세요.");
  const branch2 = token || r.upstream.get(r.branch);
  need(branch2, "가져올 원격 브랜치를 지정하세요.", "git pull --ff-only origin main");
  fetch(r, branch2);
  return integrate(r, "origin/" + branch2, ffOnly ? "ff" : "auto");
}
function upstreamInfo(r) {
  if (!r.branch) return null;
  const branch2 = r.upstream.get(r.branch);
  const link = branch2 && r.tracking.get(branch2);
  if (!link) return null;
  return { name: "origin/" + branch2, id: link, ...divergence(r, r.head, link) };
}

// src/core/inspect.ts
function describeHead(r) {
  if (!r.initialized) return "저장소를 만들기 전";
  return r.branch ? r.head ? "브랜치 " + r.branch : r.branch + " · 첫 커밋 전" : "분리된 HEAD · " + short(r.head);
}
function statusReport(r, args) {
  const { names: names2, has } = argumentsOf(args, [
    "-s",
    "--short",
    "-b",
    "--branch",
    "-sb",
    "-bs",
    "--ignored",
    "--porcelain"
  ]);
  count(names2, 0, 0, "git status --short");
  const rows = statusLines(r, has("--ignored"));
  const upstream = upstreamInfo(r);
  const line = upstream ? " · " + upstream.name + "보다 앞 " + upstream.ahead + " / 뒤 " + upstream.behind : "";
  if (has("-sb", "-bs", "-b", "--branch")) return ["## " + ref(r) + line, ...rows].join("\n");
  if (has("-s", "--short", "--porcelain")) return rows.join("\n");
  const result = [describeHead(r) + line];
  if (r.merging)
    result.push(
      unmerged(r) ? "병합 중 · 충돌 " + unmerged(r) + "개를 정리하세요." : "충돌 정리 완료 · 병합 커밋을 남기세요."
    );
  if (rows.length) result.push(...rows, "첫 칸은 등록된 변경, 둘째 칸은 작업 변경입니다.");
  else result.push("기록하지 않은 변경이 없습니다.");
  return result.join("\n");
}
function logReport(r, args) {
  const {
    names: labels,
    has,
    options: options2
  } = argumentsOf(args, ["--oneline", "--graph", "--all", "--decorate"], ["-n", "--max-count"]);
  count(labels, 0, 1, "git log --oneline --all");
  const list = reachable(r, has("--all") ? void 0 : [resolve(r, labels[0])]);
  const n = Number(options2.get("-n") ?? options2.get("--max-count") ?? list.length);
  need(Number.isSafeInteger(n) && n > 0 && n <= 100, "표시할 커밋 수를 1~100 사이로 정하세요.");
  return list.slice(0, n).map((c) => {
    const tags = names(r, c.oid);
    const prefix = has("--graph") ? c.parents.length > 1 ? "◆ " : "● " : "";
    const label2 = tags.length ? " (" + tags.join(", ") + ")" : "";
    return prefix + short(c.oid) + label2 + " " + c.message + (has("--oneline") ? "" : "\n  부모 " + (c.parents.map(short).join(", ") || "없음"));
  }).join("\n");
}
function difference(r, args) {
  const { names: names2, has } = argumentsOf(args, ["--cached", "--staged", "--name-only"]);
  const staged = has("--cached", "--staged");
  let left = staged ? snapshot(r) : r.index;
  let right = staged ? r.index : new Map([...r.work].filter(([path]) => r.index.has(path)));
  let all = staged ? paths(left, right) : paths(r.index);
  if (names2[0] === "HEAD") {
    names2.shift();
    left = snapshot(r, resolve(r));
    all = paths(left, r.index);
  }
  const unmerged2 = r.merging?.conflicts;
  if (unmerged2?.size)
    all = paths(new Map(all.map((n) => [n, ""])), new Map([...unmerged2.keys()].map((n) => [n, ""])));
  const targets = names2.length ? selectPaths(all, names2) : all;
  if (has("--name-only"))
    return targets.filter((name) => unmerged2?.has(name) || left.get(name) !== right.get(name)).join("\n");
  if (!unmerged2?.size) return diffText(left, right, targets);
  return targets.map(
    (name) => unmerged2.has(name) ? "충돌 해결 전 · " + name + " · 파일 편집에서 양쪽 내용을 비교하세요." : diffText(left, right, [name])
  ).filter(Boolean).join("\n");
}
function stages(r, path) {
  const conflict = r.merging?.conflicts.get(path);
  return [r.index.get(path), conflict?.base, conflict?.ours, conflict?.theirs];
}
function listFiles(r, args) {
  const { names: names2, has } = argumentsOf(args, ["-u", "--unmerged", "--stage", "-s"]);
  const only = has("-u", "--unmerged"), long = only || has("-s", "--stage");
  const conflicts = new Map([...r.merging?.conflicts.keys() ?? []].map((n) => [n, ""]));
  const all = paths(r.index, conflicts);
  const targets = names2.length ? selectPaths(all, names2) : all;
  return targets.flatMap(
    (path) => stages(r, path).flatMap((body, i2) => {
      if (body === void 0 || only && i2 === 0) return [];
      return [long ? "100644 " + blob(body) + " " + i2 + "	" + path : path];
    })
  ).join("\n");
}
function show(r, args) {
  count(args, 0, 1, "git show HEAD 또는 git show main:hello.py");
  const spec = args[0]?.match(/^:([0-3]):([^:]+)$/);
  if (spec) {
    const data = stages(r, spec[2])[Number(spec[1])];
    need(
      data !== void 0,
      "해당 경로에 이 스테이지 버전이 없습니다.",
      "git ls-files -s 로 연결된 버전을 확인하세요."
    );
    return data;
  }
  const [label2, path, ...more] = (args[0] ?? "HEAD").split(":");
  need(!more.length, "파일 한 개를 지정하세요.");
  const rev2 = label2 ? tip(r, resolve(r, label2)) : null;
  if (path !== void 0) {
    const text2 = (rev2 ? rev2.files : r.index).get(path);
    need(text2 !== void 0, "선택한 시점에 해당 파일이 없습니다.");
    return text2;
  }
  need(rev2, "커밋을 확인하세요.");
  const before = rev2.parents.length ? snapshot(r, rev2.parents[0]) : /* @__PURE__ */ new Map();
  return [short(rev2.oid) + " " + rev2.message, diffText(before, rev2.files)].join("\n");
}

// src/core/commands.ts
var issue = (line) => ({ type: "git", line });
var edit = (path, value) => ({ type: "edit", path, value });
var label = (a) => a.type === "git" ? a.line : a.type === "peer" ? "동료 작업 · " + a.branch + " · " + a.path : (a.value === null ? "파일 삭제 · " : "파일 저장 · ") + a.path;
function listBranches(r, includeRemote, onlyRemote) {
  const list = [];
  if (!onlyRemote) {
    if (!r.branch) list.push("* (HEAD · " + short(r.head) + ")");
    for (const name of [...r.branches.keys()].sort(compare))
      list.push((r.branch === name ? "* " : "  ") + name);
  }
  if (includeRemote || onlyRemote) {
    for (const name of [...r.tracking.keys()].sort(compare))
      list.push("  " + (onlyRemote ? "" : "remotes/") + "origin/" + name);
  }
  return list.join("\n");
}
function branches(r, args) {
  const { names: names2, has } = argumentsOf(args, ["-a", "--all", "-r", "--remotes", "-d", "--delete"]);
  const all = has("-a", "--all"), rr = has("-r", "--remotes"), drop = has("-d", "--delete");
  need(!(all && rr) && !(drop && (all || rr)), "브랜치 옵션을 한 가지만 골라 주세요.");
  if (drop) {
    count(names2, 1, 1, "git branch -d 이름");
    const key = names2[0], id2 = r.branches.get(key);
    need(id2 && key !== r.branch, "현재 브랜치 외에 존재하는 로컬 브랜치를 고르세요.");
    const base = r.upstream.get(key);
    const target = base && r.tracking.get(base) || r.head;
    need(ancestor(r, id2, target), "합쳐지지 않은 커밋이 있습니다. 먼저 병합하세요.");
    const next = new Map(r.branches), up = new Map(r.upstream);
    next.delete(key);
    up.delete(key);
    r.branches = next;
    r.upstream = up;
    return key + " 브랜치를 삭제했습니다.";
  }
  if (!names2.length || all || rr) {
    count(names2, 0, 0, "git branch -a");
    return listBranches(r, all, rr);
  }
  count(names2, 1, 2, "git branch 이름 [시작점]");
  const id = resolve(r, names2[1]);
  createRef(r, names2[0], id, "branch");
  return names2[0] + " 브랜치를 만들었습니다. 현재 위치는 " + ref(r) + "입니다.";
}
function switchBranch(r, args, checkout) {
  const { names: names2, has } = argumentsOf(
    args,
    checkout ? ["-b", "--detach"] : ["-c", "--create", "--detach", "-d"]
  );
  const create = has("-c", "--create", "-b"), detach = has("--detach", "-d");
  need(!(create && detach), "새 브랜치 만들기와 HEAD 분리 중 하나를 고르세요.");
  count(names2, 1, create ? 2 : 1, "git switch 이름 또는 git switch -c 새이름");
  const name = names2[0];
  if (create) {
    if (!r.head && names2.length === 1) {
      const key = refName(name);
      need(!r.branches.has(key) && !r.merging, "첫 커밋 전에는 새 이름을 골라 주세요.");
      r.branch = key;
      return key + "에서 첫 커밋을 준비합니다.";
    }
    const id = resolve(r, names2[1]);
    createRef(r, name, id, "branch");
    moveTo(r, id, name);
  } else if (detach || checkout && !r.branches.has(name)) {
    moveTo(r, resolve(r, name), null);
    return "분리된 HEAD · " + short(r.head) + "\n새 작업을 이어 가려면 git switch -c 이름 으로 보관하세요.";
  } else {
    const id = r.branches.get(name);
    need(id, "이 이름의 로컬 브랜치가 없습니다.", "새로 만들 때는 git switch -c " + name);
    moveTo(r, id, name);
  }
  return name + " 브랜치로 이동했습니다.";
}
function record(r, args) {
  const { names: names2, has, options: options2 } = argumentsOf(
    args,
    ["--amend", "--no-edit", "--all", "-a"],
    ["-m", "--message", "-am", "-ma"]
  );
  count(names2, 0, 0, 'git commit -m "한 줄 설명"');
  const descriptions = [...options2].filter(([k]) => ["-am", "-ma", "-m", "--message"].includes(k));
  need(
    descriptions.length <= 1 && !(descriptions.length && has("--no-edit")),
    "커밋 설명을 하나만 지정하세요."
  );
  const amend2 = has("--amend");
  const text2 = descriptions[0]?.[1] ?? (has("--no-edit") && amend2 ? tip(r)?.message : r.merging ? "Merge " + r.merging.name : "");
  need(text2, "이 연습에서는 커밋 설명이 필요합니다.", 'git commit -m "인사 문구 추가"');
  if (has("--all", "-a", "-am", "-ma")) stage(r, ["."], true);
  commit(r, text2, amend2);
  return "[" + ref(r) + " " + short(r.head) + "] " + tip(r).message;
}
function run(r, { command: cmd, args }) {
  if (cmd === "init") {
    const { names: names2, options: options2 } = argumentsOf(args, [], ["-b", "--initial-branch"]);
    count(names2, 0, 0, "git init -b main");
    need(
      [...options2.values()].every((v) => v === "main"),
      "실습의 시작 브랜치는 main입니다."
    );
    if (r.initialized) return "이미 초기화한 저장소입니다.";
    r.initialized = true;
    return "실습 폴더에 저장소를 만들었습니다. 첫 브랜치는 main입니다.";
  }
  if (cmd === "clone") {
    count(args, 1, 1, "git clone origin");
    remote(r, args[0]);
    connectClone(r);
    return "실습용 원격을 복제했습니다. main 브랜치에서 시작합니다.";
  }
  need(r.initialized, "이곳에는 아직 저장소가 없습니다.", r.remote ? "git clone origin" : "git init -b main");
  switch (cmd) {
    case "status":
      return statusReport(r, args);
    case "diff":
      return difference(r, args);
    case "log":
      return logReport(r, args);
    case "show":
      return show(r, args);
    case "rev-parse": {
      const { names: names2, has } = argumentsOf(args, ["--short", "--abbrev-ref"]);
      count(names2, 1, 1, "git rev-parse HEAD");
      if (has("--abbrev-ref")) {
        need(names2[0] === "HEAD", "여기서는 HEAD의 현재 브랜치만 확인할 수 있습니다.");
        return r.branch || "HEAD";
      }
      const id = resolve(r, names2[0]);
      return has("--short") ? short(id) : id;
    }
    case "ls-files":
      return listFiles(r, args);
    case "add": {
      const { names: names2, has, options: options2 } = argumentsOf(args, ["-u", "-A", "--all", "--update"]);
      need(options2.size <= 1, "등록 옵션을 하나만 사용하세요.");
      stage(r, names2.length ? names2 : options2.size ? ["."] : [], has("-u", "--update"));
      return "스테이지를 갱신했습니다. git diff --staged 로 확인하세요.";
    }
    case "restore": {
      const { names: names2, has, options: options2 } = argumentsOf(
        args,
        ["-S", "--staged", "-W", "--worktree", "--ours", "--theirs"],
        ["--source", "-s"]
      );
      const source = options2.get("--source") ?? options2.get("-s");
      const staged = has("-S", "--staged");
      need(!(has("--ours") && has("--theirs")), "두 버전 중 하나를 선택하세요.");
      restore(r, names2, {
        staged,
        worktree: !staged || has("-W", "--worktree"),
        source: source ? r.commits.get(resolve(r, source)).files : void 0,
        side: has("--ours") ? "ours" : has("--theirs") ? "theirs" : void 0
      });
      return staged && !has("-W", "--worktree") ? "스테이지만 복원했습니다. 파일 편집 내용은 남습니다." : "지정한 버전을 작업 파일에 반영했습니다.";
    }
    case "rm": {
      const { names: names2, has } = argumentsOf(args, ["--cached", "-r"]);
      rm(r, names2, has("--cached"), has("-r"));
      return has("--cached") ? "작업 파일을 남기고 스테이지에서 제거했습니다." : "작업 공간과 스테이지에서 제거했습니다.";
    }
    case "mv": {
      count(args, 2, 2, "git mv 이전이름 새이름");
      rename(r, args[0], args[1]);
      return "이름을 바꾸고 변경을 등록했습니다.";
    }
    case "commit":
      return record(r, args);
    case "branch":
      return branches(r, args);
    case "switch":
    case "checkout":
      return switchBranch(r, args, cmd === "checkout");
    case "tag": {
      const { names: names2 } = argumentsOf(args, []);
      if (!names2.length) return [...r.tags.keys()].sort(compare).join("\n");
      count(names2, 1, 2, "git tag 이름 [시작점]");
      createRef(r, names2[0], resolve(r, names2[1]), "tag");
      return names2[0] + " 태그를 달았습니다.";
    }
    case "merge": {
      const { names: names2, has, options: options2 } = argumentsOf(args, ["--no-ff", "--ff-only", "--abort"]);
      need(options2.size <= 1, "병합 옵션은 하나만 고르세요.");
      if (has("--abort")) {
        count(names2, 0, 0, "git merge --abort");
        abort(r);
        return "진행 중인 병합을 취소했습니다.";
      }
      count(names2, 1, 1, "git merge 브랜치");
      return integrate(r, names2[0], has("--no-ff") ? "merge" : has("--ff-only") ? "ff" : "auto");
    }
    case "revert": {
      const { names: names2 } = argumentsOf(args, ["--no-edit"]);
      count(names2, 1, 1, "git revert HEAD");
      revert(r, names2[0]);
      return short(r.head) + " · 변경을 상쇄하는 커밋을 추가했습니다.";
    }
    case "remote": {
      const { names: names2, has } = argumentsOf(args, ["-v"]);
      count(names2, 0, 0, "git remote -v");
      return r.remote ? has("-v") ? "origin  가상 동료 저장소 (fetch)\norigin  가상 동료 저장소 (push)" : "origin" : "";
    }
    case "fetch": {
      count(args, 0, 2, "git fetch origin");
      remote(r, args[0]);
      return fetch(r, args[1]);
    }
    case "push": {
      const { names: names2, has } = argumentsOf(args, ["-u", "--set-upstream"]);
      count(names2, 0, 2, "git push -u origin main");
      remote(r, names2[0]);
      return push(r, names2[1], has("-u", "--set-upstream"));
    }
    case "pull": {
      const { names: names2, has } = argumentsOf(args, ["--ff-only", "--no-rebase"]);
      need(!(has("--ff-only") && has("--no-rebase")), "이 연습에서는 가져오기 방식을 하나만 선택하세요.");
      count(names2, 0, 2, "git pull --ff-only origin main");
      remote(r, names2[0]);
      return pull(r, names2[1], !has("--no-rebase"));
    }
  }
  need(
    false,
    "이 연습에서 지원하지 않는 명령입니다.",
    "명령 목록에서 예제를 고르거나 git status 를 시도하세요."
  );
}
function execute(repo, a) {
  const next = { ...repo };
  let output = "", verb = a.type;
  if (a.type === "git") {
    const parsed = parse(a.line);
    output = run(next, parsed);
    verb = parsed.command;
  } else if (a.type === "edit") {
    change(next, a.path, a.value);
    output = a.value === null ? "파일을 작업 공간에서 지웠습니다." : "작업 파일을 저장했습니다. 스테이지의 내용은 그대로입니다.";
  } else {
    output = peerEdit(next, a.branch, a.path, a.value, a.subject);
  }
  const changed = Object.keys(repo).some((k) => repo[k] !== next[k]);
  return { repo: changed ? next : repo, output, verb, changed };
}

// src/core/course.ts
var groups = ["기록의 기본", "변경 관리", "브랜치와 병합", "이력 탐색", "협업"];
var py = "hello.py";
var readme = "README.md";
var original = hello_default.replace(/\r\n?/g, "\n");
var extended = original + "    print_git()\n";
var note = "# Learn Git\n\n작은 예제로 Git의 동작을 익힙니다.\n";
var extra = note + "\n## 실행 방법\n\npython3 hello.py\n";
var clean = (r) => changes(r).length === 0 && !r.merging;
var inHead = (r, path) => snapshot(r).get(path);
var git = (title, why, cmd, verify) => ({
  title,
  why,
  example: issue(cmd),
  verify
});
var write = (title, why, path, value, verify) => ({
  title,
  why,
  example: edit(path, value),
  verify
});
var quiz = (ask, options2, answer, explain) => ({
  ask,
  options: options2,
  answer,
  explain
});
var stages2 = (path, caption) => git(
  path + " 등록하기",
  caption,
  "git add " + path,
  ({ now, verb }) => verb === "add" && now.index.has(path) && now.index.get(path) === now.work.get(path) && !now.merging?.conflicts.has(path)
);
function history(start2, ...rows) {
  return rows.reduce(
    (r, next) => execute(r, typeof next === "string" ? issue(next) : next).repo,
    start2
  );
}
function project() {
  return history(
    newRepo(),
    edit(readme, note),
    "git add README.md",
    'git commit -m "연습 안내 작성"',
    edit(".gitignore", "*.tmp\n"),
    "git add .gitignore",
    'git commit -m "임시 파일 규칙 추가"',
    edit(py, original),
    "git add hello.py",
    'git commit -m "기본 인사 준비"'
  );
}
function cloneBase() {
  const r = project();
  const empty = newRepo(false, true);
  empty.commits = r.commits;
  empty.peer = /* @__PURE__ */ new Map([["main", r.head]]);
  return empty;
}
function connected() {
  return history(cloneBase(), "git clone origin");
}
function branchBase() {
  return history(
    project(),
    "git switch -c guide",
    edit(readme, extra),
    'git commit -am "실행 방법 기록"',
    "git switch main"
  );
}
function fork() {
  return history(branchBase(), edit(py, extended), 'git commit -am "Git 인사 출력"');
}
var peer = { type: "peer", branch: "main", path: readme, value: extra, subject: "실행 방법 기록" };
var logStep = git(
  "커밋 이력 읽기",
  "현재 브랜치가 어떤 커밋을 거쳐 왔는지 살펴보세요.",
  "git log --oneline",
  ({ verb }) => verb === "log"
);
var intro = {
  id: "select",
  title: "한 파일만 골라 커밋하기",
  group: groups[0],
  minutes: 3,
  focus: py,
  intro: "인사 코드와 실행 안내가 함께 바뀌었습니다. 코드만 먼저 기록하고 안내는 다음 작업으로 남겨 보세요.",
  initial: history(project(), edit(py, extended), edit(readme, extra)),
  goals: [
    git(
      "바뀐 파일 확인하기",
      "상태에서 둘째 칸의 M은 파일을 수정했지만 아직 등록하지 않았다는 뜻입니다.",
      "git status",
      ({ verb }) => verb === "status"
    ),
    git(
      "hello.py만 스테이지에 올리기",
      "이번 커밋에 넣을 파일을 하나만 고릅니다. README.md는 작업 공간에 남겨 두세요.",
      "git add hello.py",
      ({ now }) => now.index.get(py) === extended && now.index.get(readme) === note && !inHead(now, py)?.endsWith("    print_git()\n")
    ),
    git(
      "등록한 줄 검토하기",
      "커밋에 들어갈 줄 앞에 +가 붙습니다. 새로 호출한 함수를 확인하세요.",
      "git diff --staged",
      ({ verb, action, now }) => verb === "diff" && action.type === "git" && /^git\s+diff\s+--(?:cached|staged)(?:\s+(?:--\s+)?(?:hello\.py|\.))?$/.test(action.line.trim()) && now.index.get(py) === extended && now.index.get(readme) === note
    ),
    git(
      "코드만 커밋하기",
      "무엇을 바꿨는지 한 줄로 적어 기록합니다. 새 커밋에 안내 변경이 섞이지 않아야 합니다.",
      'git commit -m "Git 인사도 출력"',
      ({ start: start2, now, verb }) => verb === "commit" && tip(now)?.parents[0] === start2.head && inHead(now, py) === extended && inHead(now, readme) === note && now.work.get(readme) === extra
    )
  ],
  quiz: quiz(
    "커밋 뒤 README.md의 변경은 어디에 있나요?",
    ["방금 만든 커밋", "작업 공간", "휴지통"],
    1,
    "git commit은 스테이지의 버전을 기록합니다. 등록하지 않은 파일은 작업 공간에 그대로 있습니다."
  )
};
var init = {
  id: "init",
  title: "처음부터 저장소 만들기",
  group: groups[0],
  minutes: 3,
  focus: py,
  intro: "파이썬 예제가 있는 폴더에서 시작합니다. main 브랜치의 첫 커밋을 남겨 보세요.",
  initial: history(newRepo(false), edit(py, original)),
  goals: [
    git(
      "실습 폴더 초기화하기",
      "초기화한 직후에는 브랜치 이름만 있고 가리킬 커밋은 없습니다.",
      "git init -b main",
      ({ now }) => now.initialized && !now.head
    ),
    stages2(py, "아직 추적하지 않은 파일은 상태에 ??로 보입니다. 첫 커밋에 넣어 보세요."),
    git(
      "첫 커밋 남기기",
      "파일 한 개를 담는 최초 커밋을 만듭니다.",
      'git commit -m "예제 시작"',
      ({ now }) => inHead(now, py) === original && tip(now)?.parents.length === 0
    ),
    logStep
  ],
  quiz: quiz(
    "첫 커밋의 부모는 몇 개인가요?",
    ["0개", "1개", "2개"],
    0,
    "이전 기록이 없으므로 부모가 없습니다. 그 다음에 만든 커밋부터 부모를 따라갈 수 있습니다."
  )
};
var index = {
  id: "snapshot",
  title: "등록한 뒤 파일을 다시 고치면",
  group: groups[0],
  minutes: 4,
  focus: py,
  intro: "인사 함수를 호출하는 줄이 이미 등록돼 있습니다. 그 뒤에 코멘트를 더하고, 어느 버전이 기록되는지 확인하세요.",
  initial: history(project(), edit(py, extended), "git add hello.py"),
  goals: [
    write(
      "hello.py에 주석 한 줄 더하기",
      "코드 끝에 #으로 시작하는 주석을 쓰고 파일에 반영하세요. 다시 등록하지는 마세요.",
      py,
      extended + "    # 다음에는 인사말을 바꿔 본다.\n",
      ({ now }) => now.index.get(py) === extended && now.work.get(py)?.startsWith(extended) === true && now.work.get(py).slice(extended.length).trimStart().startsWith("#")
    ),
    git(
      "작업 변경만 살펴보기",
      "옵션 없는 diff는 스테이지와 작업 파일의 차이를 보여줍니다. 방금 쓴 주석을 찾으세요.",
      "git diff",
      ({ action }) => action.type === "git" && /^git\s+diff\s*$/.test(action.line.trim())
    ),
    git(
      "다시 등록하지 않고 커밋하기",
      "주석 직전의 버전만 커밋하세요. 작업 파일의 주석은 별도 변경으로 남습니다.",
      'git commit -m "함수 호출 추가"',
      ({ now }) => inHead(now, py) === extended && now.work.get(py) !== extended && now.index.get(py) === extended
    ),
    git(
      "커밋에 담긴 코드 열기",
      "HEAD가 가리키는 커밋에서 hello.py를 확인합니다.",
      "git show HEAD:hello.py",
      ({ action }) => action.type === "git" && /^git\s+show\s+HEAD:hello\.py$/.test(action.line.trim())
    )
  ],
  quiz: quiz(
    "스테이지와 작업 파일 사이의 차이를 보는 명령은?",
    ["git log", "git diff --staged", "git diff"],
    2,
    "git diff는 아직 등록하지 않은 편집을, git diff --staged는 HEAD와 스테이지의 차이를 보여줍니다."
  )
};
var undo = {
  id: "restore",
  title: "등록 취소와 편집 취소 구분하기",
  group: groups[1],
  minutes: 3,
  focus: readme,
  intro: "두 파일을 한 번에 등록했습니다. README.md는 등록을 취소하고 편집 내용도 되돌리세요. hello.py의 등록은 유지합니다.",
  initial: history(project(), edit(py, extended), edit(readme, extra), "git add ."),
  goals: [
    git(
      "README.md 등록 취소하기",
      "--staged는 해당 파일의 스테이지 버전을 HEAD에 맞춥니다. 작업 파일의 편집은 남습니다.",
      "git restore --staged README.md",
      ({ now }) => now.index.get(readme) === note && now.work.get(readme) === extra && now.index.get(py) === extended
    ),
    git(
      "README.md 편집 되돌리기",
      "이제 작업 파일을 스테이지와 같게 만듭니다. 실전에서 버릴 변경은 꼭 먼저 확인하세요.",
      "git restore README.md",
      ({ now }) => now.work.get(readme) === note && now.index.get(readme) === note && now.index.get(py) === extended
    ),
    git(
      "남아 있는 등록 확인하기",
      "왼쪽 칸에 M이 하나만 있어야 합니다.",
      "git status -s",
      ({ verb, now }) => verb === "status" && changes(now).length === 1 && now.index.get(py) === extended
    )
  ],
  quiz: quiz(
    "git restore --staged README.md로 바뀌는 곳은?",
    ["작업 파일", "스테이지", "마지막 커밋"],
    1,
    "기본 복원 원본은 HEAD입니다. --worktree를 같이 주지 않으면 작업 파일은 바뀌지 않습니다."
  )
};
var cleanLog = {
  id: "ignore",
  title: "실행 기록을 추적에서 빼기",
  group: groups[1],
  minutes: 4,
  focus: ".gitignore",
  intro: "run.log가 이미 커밋에 들어갔습니다. 작업 파일은 보관하고 앞으로 생길 로그까지 제외해 보세요.",
  initial: history(
    project(),
    edit("run.log", "sample run\n"),
    "git add run.log",
    'git commit -m "실행 예시 기록"'
  ),
  goals: [
    write(
      "*.log 제외 규칙 추가하기",
      "기존 *.tmp는 유지하고 한 줄을 더 적습니다. 이때 이미 추적한 run.log는 계속 남아 있습니다.",
      ".gitignore",
      "*.tmp\n*.log\n",
      ({ now }) => ignored(now.work, "next.log") && ignored(now.work, "test.tmp") && now.index.has("run.log")
    ),
    git(
      "작업 파일을 남기고 추적에서 빼기",
      "--cached를 사용하면 스테이지에서만 지웁니다. 파일은 남기고 다음 기록에서 제외하세요.",
      "git rm --cached run.log",
      ({ now }) => !now.index.has("run.log") && now.work.has("run.log")
    ),
    stages2(".gitignore", "다음부터 로그가 제외되도록 규칙도 함께 기록합니다."),
    git(
      "로그 제외 변경 커밋하기",
      "이전 커밋에는 파일이 남아 있습니다. 실제 비밀 정보를 기록했다면 별도 폐기와 교체가 필요합니다.",
      'git commit -m "실행 로그 추적 중단"',
      ({ now }) => !snapshot(now).has("run.log") && now.work.has("run.log") && ignored(snapshot(now), "next.log") && clean(now)
    )
  ],
  quiz: quiz(
    "이미 추적하는 파일에 제외 규칙만 추가하면 어떻게 되나요?",
    ["추적은 계속된다", "과거 커밋에서도 지워진다", "파일 내용이 가려진다"],
    0,
    "제외 규칙은 아직 추적하지 않은 경로에 적용됩니다. 과거 기록과 이미 추적한 파일은 그대로입니다."
  )
};
var repair = original.replace('print("hello git")', 'print("git".format(message)) # TODO');
var amend = {
  id: "amend",
  title: "보내기 전에 마지막 커밋 다듬기",
  group: groups[1],
  minutes: 3,
  focus: readme,
  intro: "마지막 커밋에 실행 방법이 빠졌습니다. 아직 공유하지 않은 이 기록에 준비된 안내를 추가하세요.",
  initial: history(project(), edit(readme, extra)),
  goals: [
    stages2(readme, "누락된 실행 안내를 추가합니다."),
    git(
      "같은 설명으로 마지막 기록 다시 만들기",
      "--amend는 마지막 커밋을 대체합니다. 이미 공유한 이력에 사용하기 전에는 협업자와 상의하세요.",
      "git commit --amend --no-edit",
      ({ start: start2, now }) => now.head !== start2.head && tip(now)?.parents[0] === tip(start2)?.parents[0] && tip(start2)?.message === tip(now)?.message && inHead(now, readme) === extra && clean(now)
    ),
    logStep
  ],
  quiz: quiz(
    "내용을 추가한 뒤에도 설명이 같으면 커밋 ID는 같을까요?",
    ["설명이 같으면 같다", "브랜치 이름이 같으면 같다", "내용이 달라지므로 바뀐다"],
    2,
    "커밋은 파일 트리와 부모, 작성 정보, 메시지를 함께 기록합니다. 파일 트리가 바뀌면 ID도 달라집니다."
  )
};
var branch = {
  id: "branch",
  title: "기본 브랜치에서 작업 분리하기",
  group: groups[2],
  minutes: 4,
  focus: readme,
  intro: "실행 방법을 guide 브랜치에만 기록합니다. main으로 돌아가 처음 안내가 남아 있는지도 확인하세요.",
  initial: project(),
  goals: [
    git(
      "guide 브랜치로 작업 시작하기",
      "현재 커밋을 가리키는 브랜치를 하나 더 만들고 그쪽으로 옮깁니다.",
      "git switch -c guide",
      ({ now, start: start2 }) => now.branch === "guide" && now.head === start2.head
    ),
    write(
      "README.md에 실행 방법 적기",
      "안내 맨 아래에 python3 hello.py 명령을 포함해 실행 방법을 덧붙이세요.",
      readme,
      extra,
      ({ now }) => now.branch === "guide" && !!now.work.get(readme)?.includes("python3 hello.py")
    ),
    stages2(readme, "실행 방법을 등록하세요."),
    git(
      "guide에 변경 커밋하기",
      "새 기록이 생길 때 현재 브랜치가 같이 전진합니다.",
      'git commit -m "실행 방법 기록"',
      ({ start: start2, now }) => now.branch === "guide" && now.branches.get("main") === start2.head && !!inHead(now, readme)?.includes("python3 hello.py")
    ),
    git(
      "main으로 돌아오기",
      "실행 방법이 적힌 버전은 guide에 남고 파일은 main의 버전으로 바뀝니다.",
      "git switch main",
      ({ start: start2, now }) => now.branch === "main" && now.head === start2.head && now.work.get(readme) === note && !!now.branches.get("guide") && !!inHeadAt(now, "guide", readme)?.includes("python3 hello.py")
    )
  ],
  quiz: quiz(
    "새 브랜치를 만들자마자 기존 main과 달라지는 것은?",
    ["커밋의 개수", "현재 선택한 이름", "파일 내용"],
    1,
    "git switch -c는 새 브랜치를 만들고 그쪽으로 이동합니다. 시작 커밋과 파일 내용은 같습니다."
  )
};
function inHeadAt(r, branch2, path) {
  const id = r.branches.get(branch2);
  return id ? snapshot(r, id).get(path) : void 0;
}
var ff = {
  id: "fast-forward",
  title: "앞서 있는 브랜치 따라가기",
  group: groups[2],
  minutes: 3,
  focus: readme,
  intro: "guide에서만 커밋을 한 개 더 남겼습니다. main에서 새 커밋을 추가하지 않고 해당 내용을 받으세요.",
  initial: branchBase(),
  goals: [
    git(
      "두 브랜치 확인하기",
      "현재 브랜치에는 별표가 표시됩니다.",
      "git branch",
      ({ verb, action }) => verb === "branch" && action.type === "git" && /^git\s+branch(?:\s+(?:-a|--all))?$/.test(action.line.trim())
    ),
    git(
      "main을 guide 위치로 이동하기",
      "두 이력이 갈라지지 않았습니다. 빨리 감기만 허용한 병합을 해보세요.",
      "git merge --ff-only guide",
      ({ start: start2, now }) => now.branch === "main" && now.head === start2.branches.get("guide") && now.commits.size === start2.commits.size
    ),
    git(
      "합친 guide 브랜치 지우기",
      "main이 이미 해당 커밋을 가리킵니다. -d를 사용해 guide 이름만 정리합니다.",
      "git branch -d guide",
      ({ start: start2, now }) => !now.branches.has("guide") && now.head === start2.branches.get("guide") && now.branch === "main"
    )
  ],
  quiz: quiz(
    "빨리 감기로 main에 새로 만들어진 커밋은 몇 개인가요?",
    ["0개", "1개", "2개"],
    0,
    "브랜치가 이미 존재하는 후속 커밋으로 이동합니다. 별도 병합 커밋이 생기지 않습니다."
  )
};
var combine = {
  id: "merge",
  title: "갈라진 이력을 한곳에 모으기",
  group: groups[2],
  minutes: 4,
  focus: readme,
  intro: "main에서는 코드를 바꾸고 guide에서는 문서를 고쳤습니다. 양쪽 작업을 보존한 병합 커밋을 만드세요.",
  initial: fork(),
  goals: [
    git(
      "모든 브랜치 이력 살펴보기",
      "현재 브랜치만 보면 guide의 커밋이 보이지 않습니다. --all을 붙여 살펴보세요.",
      "git log --oneline --all",
      ({ verb, action }) => verb === "log" && action.type === "git" && action.line.includes("--all")
    ),
    git(
      "main에 guide 합치기",
      "두 브랜치의 변경 파일이 다릅니다. 기록을 합치면 두 부모가 생깁니다.",
      "git merge guide",
      ({ start: start2, now }) => now.branch === "main" && tip(now)?.parents[0] === start2.head && tip(now)?.parents[1] === start2.branches.get("guide") && inHead(now, readme) === extra && inHead(now, py) === extended
    ),
    git(
      "두 번째 부모 열어 보기",
      "HEAD^2는 합쳐 온 쪽의 커밋입니다. 어떤 문서가 바뀌었는지 확인하세요.",
      "git show HEAD^2",
      ({ verb, action }) => verb === "show" && action.type === "git" && action.line.endsWith("HEAD^2")
    )
  ],
  quiz: quiz(
    "main에서 git merge guide를 실행했다면 첫째 부모는?",
    ["guide의 끝", "공통 조상", "병합 직전 main의 끝"],
    2,
    "첫째 부모는 명령을 실행한 쪽이고 둘째 부모는 합친 쪽입니다."
  )
};
var conflictRepo = history(
  project(),
  "git switch -c welcome",
  edit(readme, "# Welcome\n\nGit을 배웁니다.\n"),
  'git commit -am "환영 제목"',
  "git switch main",
  edit(readme, "# Hello\n\nGit을 배웁니다.\n"),
  'git commit -am "인사 제목"'
);
var resolved = "# Hello & Welcome\n\nGit을 배웁니다.\n";
var coversBoth = (s) => !!s && s.includes("Hello") && s.includes("Welcome") && !/^(<<<<<<<|=======|>>>>>>>)/m.test(s);
var clash = {
  id: "conflict",
  title: "충돌한 두 제목 살리기",
  group: groups[2],
  minutes: 5,
  focus: readme,
  intro: "같은 줄을 다르게 고쳤습니다. 두 인사를 모두 살려 README.md의 새 제목을 정해 보세요.",
  initial: conflictRepo,
  goals: [
    git(
      "welcome을 합쳐 충돌 확인하기",
      "파일을 자동으로 정할 수 없으면 Git은 병합 도중에 멈춥니다. UU는 양쪽이 모두 고쳤다는 뜻입니다.",
      "git merge welcome",
      ({ now }) => now.merging?.conflicts.get(readme)?.mark === "UU"
    ),
    write(
      "충돌 표시를 지우고 두 인사 남기기",
      "편집기에서 구분선과 표시를 지우고 Hello와 Welcome을 하나의 제목에 담으세요.",
      readme,
      resolved,
      ({ now }) => !!now.merging && coversBoth(now.work.get(readme)) && now.work.get(readme)?.split("\n").some(coversBoth) === true
    ),
    stages2(readme, "이 파일의 최종 내용을 정했다는 뜻으로 등록합니다."),
    git(
      "병합 커밋 완성하기",
      "모든 충돌이 해결된 후 병합을 끝냅니다.",
      'git commit -m "두 인사로 제목 통합"',
      ({ start: start2, now }) => !now.merging && tip(now)?.parents[0] === start2.head && tip(now)?.parents[1] === start2.branches.get("welcome") && coversBoth(inHead(now, readme))
    )
  ],
  quiz: quiz(
    "충돌 파일을 고친 다음 해결한 버전을 알리는 명령은?",
    ["git log", "git add README.md", "git branch"],
    1,
    "git add는 충돌한 경로의 최종 버전을 등록합니다. 이후 병합 커밋을 남기면 두 이력이 연결됩니다."
  )
};
var reverse = {
  id: "revert",
  title: "앞선 기록을 보존하며 되돌리기",
  group: groups[3],
  minutes: 3,
  focus: py,
  intro: "마지막에 잘못된 출력 코드를 넣었습니다. 바뀐 줄을 확인하고 상쇄하는 커밋을 추가하세요.",
  initial: history(project(), edit(py, repair), 'git commit -am "출력 실험"'),
  goals: [
    git(
      "최근 커밋에서 달라진 줄 확인하기",
      "HEAD에서 바뀐 줄을 확인하세요.",
      "git show HEAD",
      ({ verb }) => verb === "show"
    ),
    git(
      "마지막 변경을 되돌리는 커밋 남기기",
      "원래 커밋을 유지하며 반대 변경을 새로 기록하세요.",
      "git revert --no-edit HEAD",
      ({ start: start2, now, verb }) => verb === "revert" && tip(now)?.parents[0] === start2.head && inHead(now, py) === original
    ),
    logStep
  ],
  quiz: quiz(
    "되돌린 뒤 출력 실험 커밋은 어디에 있을까요?",
    ["새 커밋의 부모로 남는다", "이력에서 사라진다", "원격에만 남는다"],
    0,
    "revert는 기존 커밋을 보존하고 그 효과를 상쇄합니다. 이력에 두 기록이 모두 남습니다."
  )
};
var back = {
  id: "explore",
  title: "이전 버전에서 다른 길 열기",
  group: groups[3],
  minutes: 4,
  focus: py,
  intro: "현재 상태에 v1 태그를 달고 이전 커밋에 잠깐 머물렀다가, 그곳에서 retry 브랜치를 시작하세요.",
  initial: history(project(), edit(py, extended), 'git commit -am "인사 추가"'),
  goals: [
    git(
      "현재 위치에 v1 태그 달기",
      "브랜치가 움직여도 태그는 원래 위치에 남습니다.",
      "git tag v1",
      ({ start: start2, now }) => now.tags.get("v1") === start2.head
    ),
    git(
      "직전 커밋을 직접 가리키기",
      "이제 HEAD는 브랜치를 통하지 않고 커밋을 가리킵니다.",
      "git switch --detach HEAD~1",
      ({ now, start: start2 }) => now.branch === null && now.head === resolve(start2, "HEAD~1")
    ),
    git(
      "이 위치를 retry로 보관하기",
      "이전 시점에서 다시 시작할 위치에 브랜치 이름을 달아 줍니다.",
      "git switch -c retry",
      ({ now, start: start2 }) => now.branch === "retry" && now.head === resolve(start2, "HEAD~1") && now.tags.get("v1") === start2.head
    )
  ],
  quiz: quiz(
    "retry에서 새 커밋을 만들면 같이 움직이는 것은?",
    ["v1", "main", "retry"],
    2,
    "현재 선택한 브랜치와 HEAD가 움직입니다. 다른 브랜치와 태그는 해당 참조를 바꾸기 전까지 그대로입니다."
  )
};
var clone = {
  id: "clone",
  title: "원격 저장소에서 시작하기",
  group: groups[4],
  minutes: 3,
  focus: readme,
  intro: "가상 동료가 올려 둔 예제를 받아 봅니다. 여기서 origin은 실습용 저장소 이름입니다. 실제 주소를 입력하지 마세요.",
  initial: cloneBase(),
  goals: [
    git(
      "실습용 저장소 복제하기",
      "실제 작업에서는 origin 자리에 저장소 주소를 입력합니다. 실습에서는 미리 준비한 origin만 쓸 수 있습니다.",
      "git clone origin",
      ({ now }) => now.initialized && now.head === now.peer.get("main") && now.upstream.get("main") === "main"
    ),
    git(
      "복제된 원격 이름 확인하기",
      "연결한 상대의 이름은 origin입니다. 여기서는 통신하지 않습니다.",
      "git remote -v",
      ({ verb }) => verb === "remote"
    ),
    git(
      "로컬과 추적 브랜치 살펴보기",
      "main은 내 브랜치, origin/main은 지난번에 확인한 상대의 브랜치를 가리킵니다.",
      "git branch -a",
      ({ verb, action }) => verb === "branch" && action.type === "git" && / (-a|--all)$/.test(action.line.trim())
    )
  ],
  quiz: quiz(
    "내가 git commit을 실행하면 바로 움직이는 것은?",
    ["origin의 main", "현재 내 브랜치", "origin/main까지 모두"],
    1,
    "로컬에서 커밋한 뒤에 push해야 동료와 공유하는 브랜치를 업데이트할 수 있습니다."
  )
};
var fetchStep = git(
  "가상 동료의 새 커밋 가져오기",
  "먼저 추적 참조만 갱신합니다. 내 브랜치와 작업 파일은 유지됩니다.",
  "git fetch origin",
  ({ now, start: start2, verb }) => verb === "fetch" && now.tracking.get("main") === now.peer.get("main") && now.head === start2.head && same(now.work, start2.work)
);
var get = {
  id: "fetch",
  title: "가져온 뒤 확인하고 반영하기",
  group: groups[4],
  minutes: 4,
  focus: readme,
  intro: "동료가 원격 main에 실행 방법을 올렸습니다. 작업 파일은 바로 바꾸지 말고 먼저 내용을 확인하세요.",
  initial: history(connected(), peer),
  goals: [
    fetchStep,
    git(
      "가져온 커밋 확인하기",
      "내 파일에 적용하기 전에 origin/main에서 달라진 내용을 읽습니다.",
      "git show origin/main",
      ({ verb, action }) => verb === "show" && action.type === "git" && action.line.includes("origin/main")
    ),
    git(
      "main에 반영하기",
      "현재 갈림길이 없으므로 로컬 브랜치를 원격 쪽으로 전진시킵니다.",
      "git merge --ff-only origin/main",
      ({ now }) => now.head === now.peer.get("main") && now.branch === "main" && inHead(now, readme) === extra
    )
  ],
  quiz: quiz(
    "git fetch 직후 동료의 수정이 반영된 곳은?",
    ["내 작업 파일", "내 main", "origin/main 추적 참조"],
    2,
    "fetch는 상대의 정보를 내 저장소로 가져옵니다. 내 main에 합칠 시점은 따로 정할 수 있습니다."
  )
};
var publish = {
  id: "publish",
  title: "새 브랜치만 올리기",
  group: groups[4],
  minutes: 3,
  focus: readme,
  intro: "실행 방법을 guide 브랜치에 커밋했습니다. 상대의 main은 그대로 두고 내 작업을 별도 브랜치로 보냅니다.",
  initial: history(
    connected(),
    "git switch -c guide",
    edit(readme, extra),
    'git commit -am "실행 방법 기록"'
  ),
  goals: [
    git(
      "로컬 브랜치와 원격 연결하기",
      "-u 옵션은 다음 push에서 사용할 업스트림을 설정합니다.",
      "git push -u origin guide",
      ({ now, start: start2 }) => now.peer.get("guide") === start2.head && now.upstream.get("guide") === "guide" && now.peer.get("main") === start2.peer.get("main")
    ),
    write(
      "안내에 짧은 설명 덧붙이기",
      "파일 끝에 새 문장을 쓰고 반영하세요.",
      readme,
      extra + "\n표준 라이브러리만 사용합니다.\n",
      ({ now }) => now.branch === "guide" && !!now.work.get(readme)?.startsWith(extra) && !!now.work.get(readme)?.slice(extra.length).trim()
    ),
    git(
      "변경을 한 번 더 커밋하기",
      "-a는 이미 추적 중인 파일의 변경을 한 번에 등록합니다. 새 파일이라면 먼저 git add가 필요합니다.",
      'git commit -am "설치 안내 추가"',
      ({ now, start: start2 }) => now.branch === "guide" && tip(now)?.parents[0] === start2.head && !!inHead(now, readme)?.startsWith(extra) && !!inHead(now, readme)?.slice(extra.length).trim()
    ),
    git(
      "연결해 둔 곳으로 다시 보내기",
      "설정한 업스트림을 사용합니다. main이 움직이지 않았는지 살펴보세요.",
      "git push",
      ({ now, start: start2, verb }) => verb === "push" && now.peer.get("main") === start2.peer.get("main") && now.peer.get("guide") === now.head && now.head !== start2.head
    )
  ],
  quiz: quiz(
    "git push -u origin guide에서 -u의 효과는?",
    ["다음 작업을 위한 업스트림 설정", "기존 main 덮어쓰기", "다른 사람의 변경 취소"],
    0,
    "로컬 guide가 추적할 원격 브랜치의 관계를 보관합니다. 이후에는 git push만으로 전송할 수 있습니다."
  )
};
var together = {
  id: "together",
  title: "앞서 간 동료와 이력 맞추기",
  group: groups[4],
  minutes: 4,
  focus: py,
  intro: "내가 인사 코드를 작업하는 동안 동료가 실행 안내를 올렸습니다. 양쪽 커밋을 모두 담아 공유하세요.",
  initial: history(connected(), edit(py, extended), 'git commit -am "인사 호출 추가"', peer),
  goals: [
    fetchStep,
    git(
      "가져온 이력을 내 main과 합치기",
      "두 갈래의 이력이 모두 필요합니다. fast-forward로 끝낼 수 없는 경우입니다.",
      "git merge origin/main",
      ({ start: start2, now }) => now.branch === "main" && tip(now)?.parents[0] === start2.head && tip(now)?.parents[1] === start2.peer.get("main")
    ),
    git(
      "합쳐진 이력 공유하기",
      "내 브랜치가 상대의 커밋까지 포함했으므로 가상 원격 저장소에 보낼 수 있습니다.",
      "git push",
      ({ now, start: start2 }) => now.peer.get("main") === now.head && now.head !== start2.head && inHead(now, readme) === extra && inHead(now, py) === extended && clean(now)
    )
  ],
  quiz: quiz(
    "원격이 먼저 바뀐 경우 우선 할 일은?",
    ["브랜치 삭제", "가져와서 차이 확인", "파일 전체 삭제"],
    1,
    "원격의 이력을 가져온 뒤, 변경이 겹치는지 확인하고 필요한 작업을 합쳐 보냅니다."
  )
};
var playground = {
  id: "play",
  title: "자유 실습",
  group: groups[0],
  minutes: 0,
  focus: py,
  initial: connected(),
  goals: [],
  quiz: null,
  intro: "수업과 별개인 작은 저장소입니다. 코드나 문서를 만들고, 브랜치를 나누고, 동료의 가상 커밋도 추가해 보세요."
};
var course = [
  intro,
  init,
  index,
  undo,
  cleanLog,
  amend,
  branch,
  ff,
  combine,
  clash,
  reverse,
  back,
  clone,
  get,
  publish,
  together
];
var lessons = [...course, playground];
function lesson(id) {
  const item = lessons.find((l) => l.id === id);
  if (!item) throw new LessonError("수업 ID를 확인하세요.");
  return item;
}
function progress(task, prev, before, action, result) {
  const goal = task.goals[prev];
  if (!goal) return prev;
  return goal.verify({ start: task.initial, before, action, now: result.repo, verb: result.verb }) ? prev + 1 : prev;
}

// src/core/workbook.ts
var start = (l) => ({ repo: l.initial, step: 0, answer: -1, attempts: 0 });
var emptyWalk = () => ({ records: [], cursor: 0 });
var blankBook = () => ({ active: course[0].id, walks: /* @__PURE__ */ new Map() });
var walk = (book, id = book.active) => book.walks.get(id) ?? emptyWalk();
var frame = (l, w) => w.cursor ? w.records[w.cursor - 1].result : start(l);
var current = (book, id = book.active) => frame(lesson(id), walk(book, id));
var done = (item, f) => !!item.quiz && f.step === item.goals.length && f.answer === item.quiz.answer;
var display = (task, event) => event.type === "answer" ? "확인 문제 · " + task.quiz.options[event.choice] : label(event);
function summary(book) {
  const rows = lessons.map((l) => {
    const w = walk(book, l.id), v = frame(l, w);
    return {
      id: l.id,
      title: l.title,
      group: l.group,
      step: v.step,
      total: l.goals.length,
      attempts: v.attempts,
      complete: done(l, v),
      actions: w.cursor,
      redo: w.records.length - w.cursor
    };
  });
  const active = rows.filter((row2) => row2.total);
  return {
    tasks: active.length,
    completed: active.filter((row2) => row2.complete).length,
    steps: active.reduce((n, row2) => n + row2.step, 0),
    total: active.reduce((n, row2) => n + row2.total, 0),
    rows
  };
}
function clipped(text2) {
  if (text2.length <= 7e3) return text2;
  return text2.slice(0, 6900).replace(/[\uD800-\uDBFF]$/, "") + "\n… 긴 출력은 여기까지 표시합니다. 파일별 변경 보기를 이용하세요.";
}
function act(l, prior, event) {
  if (event.type === "answer") {
    const quiz2 = l.quiz;
    need(quiz2 && prior.step === l.goals.length && !done(l, prior), "남은 실습 단계를 먼저 마치세요.");
    need(
      Number.isSafeInteger(event.choice) && event.choice >= 0 && event.choice < quiz2.options.length,
      "답을 하나 고르세요."
    );
    const result2 = { ...prior, answer: event.choice, attempts: prior.attempts + 1 };
    return {
      action: event,
      result: result2,
      output: done(l, result2) ? quiz2.explain : "다시 생각해 보세요. 실습 기록에서 변화를 확인할 수 있습니다.",
      changed: false
    };
  }
  const outcome = execute(prior.repo, event);
  const step = progress(l, prior.step, prior.repo, event, outcome);
  const result = { ...prior, repo: outcome.repo, step };
  return { action: event, result, output: clipped(outcome.output), changed: outcome.changed };
}
function select(book, id) {
  lesson(id);
  return id === book.active ? book : { ...book, active: id };
}
function setWalk(book, id, w) {
  const walks = new Map(book.walks);
  if (!w.records.length) walks.delete(id);
  else walks.set(id, w);
  const updated = { ...book, walks };
  need(
    [...walks.values()].reduce((n, x2) => n + x2.records.length, 0) <= limits.operations,
    "실습 기록이 2,800개를 넘었습니다. 백업한 뒤 오래된 수업을 초기화하세요."
  );
  return updated;
}
function undoTo(book, cursor) {
  const previous = walk(book);
  need(
    Number.isSafeInteger(cursor) && cursor >= 0 && cursor <= previous.records.length,
    "이동할 수 없는 실습 시점입니다."
  );
  return setWalk(book, book.active, { ...previous, cursor });
}
function append(book, event) {
  const original2 = walk(book), l = lesson(book.active);
  need(
    original2.cursor < limits.commands,
    "이 수업에 450개까지 기록할 수 있습니다. 백업한 뒤 새로 시작하세요."
  );
  const review = act(l, frame(l, original2), normalizeEvent(event));
  const records = original2.records.slice(0, original2.cursor);
  records.push(review);
  const next = setWalk(book, book.active, { records, cursor: records.length });
  encode(next);
  return next;
}
function serialize(l, w) {
  return { id: l.id, cursor: w.cursor, events: w.records.map((r) => r.action) };
}
function encode(book) {
  const entries = [];
  for (const l of lessons) {
    const w = book.walks.get(l.id);
    if (!w) continue;
    const value = serialize(l, w);
    need(
      size(JSON.stringify(value)) <= limits.session,
      "수업 하나에 저장할 수 있는 640,000바이트를 넘었습니다. 작업을 줄이거나 번들로 옮기세요."
    );
    entries.push(value);
  }
  const s = JSON.stringify({ format: "galpi/1", active: book.active, entries }) + "\n";
  need(size(s) <= limits.all, "보관할 수 있는 전체 실습 기록 6 MiB를 넘었습니다.");
  return s;
}
function row(x2) {
  need(x2 !== null && typeof x2 === "object" && !Array.isArray(x2), "기록 항목의 형식을 확인하세요.");
  return x2;
}
function shape(data, keys) {
  need(
    Object.keys(data).length === keys.length && keys.every((k) => Object.hasOwn(data, k)),
    "기록에 빠지거나 알 수 없는 값이 있습니다."
  );
}
function text(v) {
  need(typeof v === "string", "문자열 형식이 필요한 항목이 있습니다.");
  return v;
}
function integer(v, max) {
  need(
    typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max,
    "기록의 순서나 번호를 확인하세요."
  );
  return v;
}
function normalizeEvent(item) {
  const r = row(item);
  switch (r.type) {
    case "git": {
      shape(r, ["type", "line"]);
      const line = text(r.line);
      need(safeText(line) && line.length <= 280, "명령은 한 줄 280자까지 입력하세요.");
      return { type: "git", line: line.trim().replaceAll("	", " ") };
    }
    case "edit": {
      shape(r, ["type", "path", "value"]);
      return {
        type: "edit",
        path: pathOf(text(r.path)),
        value: r.value === null ? null : content(text(r.value))
      };
    }
    case "peer": {
      shape(r, ["type", "branch", "path", "value", "subject"]);
      return {
        type: "peer",
        branch: refName(text(r.branch)),
        path: pathOf(text(r.path)),
        value: content(text(r.value)),
        subject: message(text(r.subject))
      };
    }
    case "answer":
      shape(r, ["type", "choice"]);
      return { type: "answer", choice: integer(r.choice, 2) };
    default:
      throw new LessonError("지원하지 않는 실습 동작입니다.");
  }
}
function decode(input) {
  need(size(input) <= limits.all, "백업은 6 MiB까지 열 수 있습니다.");
  let raw;
  try {
    raw = JSON.parse(input);
  } catch {
    throw new LessonError("올바른 JSON 파일을 사용하세요.");
  }
  const data = row(raw);
  shape(data, ["format", "active", "entries"]);
  need(
    data.format === "galpi/1" && Array.isArray(data.entries) && data.entries.length <= lessons.length,
    "갈피 1.0 백업 파일을 선택하세요."
  );
  const active = lesson(text(data.active)).id;
  const walks = /* @__PURE__ */ new Map();
  let remaining = limits.operations;
  for (const item of data.entries) {
    const entry = row(item);
    shape(entry, ["id", "cursor", "events"]);
    const task = lesson(text(entry.id));
    need(!walks.has(task.id), "한 수업이 두 번 저장됐습니다.");
    need(
      Array.isArray(entry.events) && entry.events.length <= limits.commands && entry.events.length <= remaining,
      "실습 기록 수가 한도를 넘었습니다."
    );
    const cursor = integer(entry.cursor, entry.events.length);
    remaining -= entry.events.length;
    const actions = entry.events.map(normalizeEvent);
    need(
      size(JSON.stringify({ id: task.id, cursor, events: actions })) <= limits.session,
      "수업의 기록 크기를 확인하세요."
    );
    let prior = start(task);
    const records = [];
    for (const action of actions) {
      try {
        const next = act(task, prior, action);
        records.push(next);
        prior = next.result;
      } catch (err) {
        throw new LessonError(task.title + " · " + (records.length + 1) + "번째 활동 · " + describe(err));
      }
    }
    walks.set(task.id, { records, cursor });
  }
  const book = { active, walks };
  encode(book);
  return book;
}

// src/core/export.ts
function checkoutInfo(r) {
  const refs = exportRefs(r);
  const all = reachable(r, [...refs.values()]);
  const files = /* @__PURE__ */ new Set();
  for (const c of all) for (const name of c.files.keys()) files.add(name);
  return {
    commits: all.length,
    paths: [...files].sort(),
    refs: [...refs.entries()].map(([name, id]) => ({ name, id })),
    dirty: !!statusLines(r).length || !!r.merging
  };
}
function detail(book) {
  const l = lesson(book.active);
  const f = current(book), r = f.repo;
  return {
    id: l.id,
    title: l.title,
    step: f.step,
    goal: l.goals[f.step]?.title ?? (f.answer !== l.quiz?.answer ? l.quiz?.ask : null),
    initialized: r.initialized,
    branch: r.branch,
    head: r.head,
    branches: Object.fromEntries(r.branches),
    tags: Object.fromEntries(r.tags),
    tracking: Object.fromEntries(r.tracking),
    origin: r.remote ? Object.fromEntries(r.peer) : null,
    status: statusLines(r, true),
    unmerged: [...r.merging?.conflicts.keys() ?? []],
    log: reachable(r).map((c) => ({
      id: c.oid,
      message: c.message,
      parents: c.parents,
      refs: names(r, c.oid)
    }))
  };
}
var escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
function report(book, includeActions = false) {
  const stats = summary(book), rowMap = new Map(stats.rows.map((r) => [r.id, r]));
  const rows = course.map((l, i2) => {
    const d = rowMap.get(l.id);
    const mode = d.complete ? "완료" : d.step === d.total ? "확인 문제" : d.actions ? "진행 중" : "시작 전";
    return "<tr><td>".concat(i2 + 1, "</td><td>").concat(l.group, '</td><th scope="row">').concat(l.title, "</th><td>").concat(d.step, " / ").concat(d.total, "</td><td>").concat(d.attempts, '회</td><td class="').concat(d.complete ? "ok" : "", '">').concat(mode, "</td></tr>");
  });
  const pages = includeActions ? stats.rows.filter((r) => r.actions).map((row2) => {
    const l = lesson(row2.id);
    const v = walk(book, l.id), latest = current(book, l.id), s = latest.repo;
    const logs = v.records.slice(0, v.cursor).map((e, i2) => {
      const before = i2 ? v.records[i2 - 1].result.step : 0;
      const step = before < e.result.step ? l.goals[before].title : "";
      return "<tr><td>".concat(i2 + 1, '</td><th scope="row"><code>').concat(escape(display(l, e.action)), "</code>").concat(step ? "<small>" + step + "</small>" : "", "</th><td>").concat(escape(ref(e.result.repo)), "</td><td>").concat(short(e.result.repo.head) || "—", "</td></tr>");
    });
    return "<section><h2>".concat(l.title, "</h2><p>").concat(l.intro, "</p>\n      <table><thead><tr><th>순서</th><th>활동</th><th>현재 위치</th><th>HEAD</th></tr></thead><tbody>").concat(logs.join(""), "</tbody></table>\n      <p>로컬 브랜치 ").concat(s.branches.size, "개　·　현재 이력 ").concat(reachable(s).length, "개</p>\n      ").concat(l.quiz && latest.attempts ? "<aside><b>" + l.quiz.ask + "</b><p>" + l.quiz.explain + "</p></aside>" : "", "</section>");
  }) : [];
  return '<!doctype html>\n<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'">\n<title>갈피 · Git 실습 기록</title>\n<style>\n*{box-sizing:border-box}html{font:16px/1.55 system-ui,\'Malgun Gothic\',sans-serif;background:#eff3f8;color:#1b2c45;overflow-wrap:anywhere}body{max-width:975px;margin:32px auto;padding:clamp(1rem,6vw,4rem);background:#fff}header{font-weight:700;letter-spacing:.06em;color:#2352c2;padding-bottom:.7em;border-bottom:2px solid}\nh1{font-size:1.9em;letter-spacing:-.05em;margin:.55em 0 .15em}h2{font-size:1.38em}p{margin:.45em 0}table{width:100%;border-collapse:collapse;font-size:.89em;text-align:left;margin:1.4em 0}td,th{padding:.66em .52em;vertical-align:top;border-bottom:1px solid #d7e1ee}thead{color:#324a70;background:#eaf0fb;display:table-header-group}td:first-child{color:#5a6e8e}td:last-child{text-align:right}.ok{font-weight:bold;color:#106450}\ntr,aside{break-inside:avoid}small{display:block;color:#2b579b;margin-top:.22em}aside{border-left:3px solid #275fce;background:#eff4fd;padding:.8em 1.1em}footer{margin-top:2em;color:#566986;font-size:.85em}section{margin-top:3.2em}\n@media(max-width:620px){html{font-size:13px}body{margin:0}td,th{padding:.5em .26em}td:nth-child(2):not(:last-child){max-width:5em}main>table td:nth-child(2),main>table th:nth-child(2){display:none}}\n@page{size:A4;margin:16mm}\n@media print{html{background:white;font-size:10pt;print-color-adjust:exact}body{max-width:none;margin:0;padding:0}section{margin:0;break-before:page}th,td{padding:.55em}h2{break-after:avoid}}\n</style></head><body><header>갈피　/　GIT 실습 기록</header>\n<main><h1>수업 '.concat(stats.completed, " / ").concat(stats.tasks, " 완료</h1>\n<p>총 ").concat(stats.total, "단계 중 ").concat(stats.steps, "단계를 마쳤습니다. 각 수업은 마지막 확인 문제까지 맞히면 완료됩니다.</p>\n<table><thead><tr><th>순서</th><th>과정</th><th>수업</th><th>단계</th><th>응답</th><th>상태</th></tr></thead><tbody>").concat(rows.join(""), "</tbody></table>\n<p>자유 실습에서 ").concat(rowMap.get("play").actions, "개 활동을 기록했습니다.</p>\n<p>직접 복습할 때 쓰는 기록입니다. 공식 수료증이나 평가 결과로 사용할 수 없습니다.</p>\n").concat(pages.join(""), "</main><footer>갈피 1.0　·　").concat(includeActions ? "현재 시점까지의 명령과 파일 이름을 포함합니다." : "명령과 파일 내용을 포함하지 않습니다.", "</footer></body></html>\n");
}

// src/cli.ts
var help = '갈피 1.0 · 오프라인 Git 연습\nnode galpi.mjs 명령 [파일] [옵션] [-o 새 파일]\n\n  list                                수업 ID와 단계 수\n  start [--task id]                   새 실습 기록\n  sample                              각 수업의 예시 풀이 기록\n  status 연습.json [--task id]        현재 목표, 브랜치와 이력\n  check 연습.json                     모든 동작과 되살리기 기록 재검사\n  run 연습.json --line "git status"   실습창에서 명령 한 줄 실행\n  edit 연습.json --path 이름 --file 파일   로컬 텍스트를 작업 공간에 복사\n  answer 연습.json --choice 번호      확인 문제에 응답 (1~3)\n  move 연습.json --step 번호          해당 활동 직후로 이동 (0부터)\n  report 연습.json [--history]        HTML 학습 기록\n  bundle 연습.json [-o 연습.bundle]   로컬 브랜치와 태그로 Git 번들 생성\n\nrun, edit, answer, move, bundle에서 --task로 수업을 선택합니다.\n실습은 메모리에서 처리합니다. 파일 내용이나 외부 명령을 실행하지 않습니다.\n기존 파일은 덮어쓰지 않습니다. -o를 생략하면 표준 출력으로 보냅니다.\nbundle은 -o를 생략하면 저장 전 확인 정보를 보여 줍니다.\n';
var options = {
  help: { type: "boolean", short: "h" },
  out: { type: "string", short: "o" },
  task: { type: "string" },
  path: { type: "string" },
  file: { type: "string" },
  line: { type: "string" },
  step: { type: "string" },
  choice: { type: "string" },
  history: { type: "boolean" }
};
var valid = {
  list: [],
  start: ["task"],
  sample: [],
  status: ["task"],
  check: [],
  run: ["task", "line"],
  edit: ["task", "path", "file"],
  answer: ["task", "choice"],
  move: ["task", "step"],
  report: ["history"],
  bundle: ["task"]
};
async function read(path, max) {
  const file = await open(path, "r");
  try {
    const stat = await file.stat();
    need(stat.isFile() && stat.size <= max, "파일의 종류나 용량을 확인하세요.");
    const chunks = [];
    let bytes = 0;
    for await (const data of file.createReadStream({ end: max, autoClose: false })) {
      bytes += data.length;
      need(bytes <= max, "파일이 너무 큽니다.");
      chunks.push(data);
    }
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
    } catch {
      throw new LessonError("UTF-8 텍스트를 선택하세요.");
    }
  } finally {
    await file.close();
  }
}
async function run2() {
  const {
    tokens,
    values,
    positionals: [cmd, ...files]
  } = parseArgs({ options, allowPositionals: true, tokens: true });
  if (values.help || !cmd) {
    process.stdout.write(help);
    return;
  }
  need(Object.hasOwn(valid, cmd), "지원하지 않는 명령입니다. --help로 확인하세요.");
  const seen = /* @__PURE__ */ new Set();
  for (const token of tokens) {
    if (token.kind !== "option") continue;
    const k = token.name;
    need(k === "out" || valid[cmd].includes(k), "이 명령에 사용할 수 없는 옵션입니다. " + k);
    need(!seen.has(k), "옵션을 한 번씩만 지정하세요.");
    if (typeof token.value === "string") need(token.value.trim(), "옵션에 값이 필요합니다. " + k);
    seen.add(k);
  }
  const put = async (data) => {
    if (values.out !== void 0) await writeFile(values.out, data, { flag: "wx", mode: 384 });
    else process.stdout.write(data);
  };
  const json = (data) => put(JSON.stringify(data, null, 2) + "\n");
  need(files.length === (["list", "start", "sample"].includes(cmd) ? 0 : 1), "입력 파일 수를 확인하세요.");
  if (cmd === "list")
    return json(
      lessons.map((l) => ({
        id: l.id,
        title: l.title,
        steps: l.goals.length,
        question: l.quiz?.ask ?? null,
        choices: l.quiz?.options ?? []
      }))
    );
  if (cmd === "start") return put(encode(select(blankBook(), values.task ?? course[0].id)));
  if (cmd === "sample") {
    let out = blankBook();
    for (const l of course) {
      out = select(out, l.id);
      for (const g of l.goals) out = append(out, g.example);
      out = append(out, { type: "answer", choice: l.quiz.answer });
    }
    return put(encode(out));
  }
  const b = decode(await read(files[0], limits.all));
  const book = select(b, values.task ?? b.active);
  const f = current(book);
  if (cmd === "status") return json(detail(book));
  if (cmd === "check") return json(summary(book));
  if (cmd === "report") return put(report(book, !!values.history));
  if (cmd === "bundle") return values.out === void 0 ? json(checkoutInfo(f.repo)) : put(bundle(f.repo));
  const number = (raw) => {
    need(raw !== void 0 && /^\d{1,4}$/.test(raw), "번호를 숫자로 입력하세요.");
    return Number(raw);
  };
  if (cmd === "move") return put(encode(undoTo(book, number(values.step))));
  let next = book;
  if (cmd === "edit") {
    need(values.path && values.file, "--path와 --file이 필요합니다.");
    next = append(book, edit(values.path, await read(values.file, limits.fileBytes)));
  } else if (cmd === "answer") {
    next = append(book, { type: "answer", choice: number(values.choice) - 1 });
  } else {
    need(values.line, "--line으로 연습할 명령을 적어 주세요.");
    next = append(book, issue(values.line));
  }
  const result = walk(next).records.at(-1);
  console.error(result.output);
  const goal = lesson(next.active).goals[result.result.step];
  if (goal) console.error("다음 목표 · " + goal.title);
  return put(encode(next));
}
process.stdout.on("error", (err) => {
  if (err.code !== "EPIPE") process.exitCode = 1;
});
run2().catch((err) => {
  const hints = {
    EEXIST: "이미 있는 파일에는 쓰지 않았습니다.",
    ENOENT: "입력 파일과 폴더의 경로를 확인하세요.",
    EACCES: "파일 권한을 확인하세요."
  };
  console.error("갈피 · " + (hints[err.code] || describe(err)));
  process.exitCode = 1;
});
