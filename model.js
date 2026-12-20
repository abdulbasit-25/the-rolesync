// Row-major weights exported from RJDB inference.npz. Gate order: i, f, g, o.
const EMBEDDING_ROWS = 30000;
const MAX_SEQUENCE_LENGTH = 220;
const EXPECTED_WEIGHT_COUNT =
  EMBEDDING_ROWS * 128 +
  2 * (128 * 256 + 64 * 256 + 256) +
  512 * 128 +
  128 +
  128 * 64 +
  64 +
  64 * 2 +
  2;

function escapeCharacterClass(value) {
  return value.replace(/[\\\]\-^]/g, "\\$&");
}

export function tokenizeText(text, words, filters) {
  if (typeof text !== "string") throw Error("Model inputs must be text.");
  if (!words || typeof words !== "object" || Array.isArray(words))
    throw Error("Invalid model vocabulary.");
  if (typeof filters !== "string" || words["<OOV>"] !== 1)
    throw Error("Invalid model vocabulary.");

  const filterPattern = filters
    ? new RegExp(`[${escapeCharacterClass(filters)}]`, "g")
    : null;
  const normalized = text
    .toLowerCase()
    .replace(/#+/g, " ")
    .replace(/[\*_`>]/g, " ")
    .replace(/[^a-z0-9.,/+#\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const filtered = filterPattern
    ? normalized.replace(filterPattern, " ")
    : normalized;
  const tokens = filtered.split(/\s+/).filter(Boolean);
  if (!tokens.length) throw Error("Enter English text in both fields.");
  const selected = tokens.slice(0, MAX_SEQUENCE_LENGTH);
  return {
    tokens: selected,
    ids: selected.map((token) =>
      Object.hasOwn(words, token) ? words[token] : 1,
    ),
    tokenCount: tokens.length,
    truncated: tokens.length > MAX_SEQUENCE_LENGTH,
  };
}

export function predictor(buf, [words, filters]) {
  const data = new Float32Array(buf);
  if (data.length !== EXPECTED_WEIGHT_COUNT)
    throw Error("Invalid model dimensions.");
  let pos = 0;
  function take(n) {
    pos += n;
    return data.subarray(pos - n, pos);
  }
  const embed = take(30000 * 128),
    dirs = [0, 1].map(() => [take(128 * 256), take(64 * 256), take(256)]);
  const dense = [
    [512, 128],
    [128, 64],
    [64, 2],
  ].map(([n, k]) => [take(n * k), take(k)]);
  if (pos !== EXPECTED_WEIGHT_COUNT) throw Error("Invalid model dimensions.");
  if (data.some((value) => !Number.isFinite(value)))
    throw Error("Model contains invalid weights.");
  if (
    !words ||
    typeof words !== "object" ||
    Array.isArray(words) ||
    typeof filters !== "string" ||
    words["<OOV>"] !== 1 ||
    Object.values(words).some(
      (id) => !Number.isInteger(id) || id < 1 || id >= EMBEDDING_ROWS,
    )
  )
    throw Error("Invalid model vocabulary.");

  const sigmoid = (x) => 1 / (1 + Math.exp(-x));
  function multiply(input, w, out) {
    for (let i = 0, t = 0; i < input.length; i++)
      for (let j = 0; j < out.length; j++, t++) out[j] += input[i] * w[t];
  }
  function encode(text) {
    const { ids, tokenCount } = tokenizeText(text, words, filters);
    let out = new Float32Array(128);
    if (ids.length === 220) out.fill(-Infinity);
    dirs.forEach(([a, b, bias], d) => {
      if (d) ids.reverse();
      let h = new Float32Array(64),
        c = h.slice(),
        z = new Float32Array(256);
      for (const id of ids) {
        z.set(bias);
        multiply(embed.subarray(id * 128, id * 128 + 128), a, z);
        multiply(h, b, z);
        for (let i = 0; i < 64; i++) {
          c[i] =
            sigmoid(z[64 + i]) * c[i] + sigmoid(z[i]) * Math.tanh(z[128 + i]);
          h[i] = sigmoid(z[192 + i]) * Math.tanh(c[i]);
          out[d * 64 + i] = Math.max(out[d * 64 + i], h[i]);
        }
      }
    });
    return [out, tokenCount];
  }
  return (cv, jd) => {
    let [u, r] = encode(cv),
      [v, j] = encode(jd);
    let x = [
      ...u,
      ...v,
      ...u.map((a, i) => Math.abs(a - v[i])),
      ...u.map((a, i) => a * v[i]),
    ];
    for (let [w, b] of dense) {
      let y = b.slice();
      multiply(x, w, y);
      x = y.length === 2 ? y : y.map((a) => Math.max(0, a));
    }
    return {
      strong: x[1] > x[0],
      confidence: +(sigmoid(Math.abs(x[1] - x[0])) * 100).toFixed(1),
      truncated: Math.max(r, j) > 220,
    };
  };
}
