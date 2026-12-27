// Pure model for "A nagy pénzszerzés": signed whole numbers as money
// cards — a cash card (készpénz) is +1 Ft, a debt card (adósság) is −1 Ft,
// and a cash card together with a debt card is a 0-pair (0 Ft). No React
// here: components/MoneyCards renders a wallet, the egesz/ tasks drive it.
//
// A token is { id, kind: 'cash' | 'debt', origin, removed, pairId }:
// `origin` is 'start' (in the wallet when the task began), 'added' (taken
// from the bank by the student) or 'zero' (part of a 0-pair asked from
// the bank); `removed` marks a card taken away in a subtraction (still
// drawn, struck through, as in the textbook); `pairId` groups a cash and
// a debt card the student matched up as a 0-pair while reading the result.

let nextId = 1
const newId = () => `t${nextId++}`

export function makeToken(kind, origin) {
  return { id: newId(), kind, origin, removed: false, pairId: null }
}

/** Cards worth `value` Ft: that many cash cards, or debt cards if negative. */
export function tokensForValue(value) {
  const kind = value >= 0 ? 'cash' : 'debt'
  return Array.from({ length: Math.abs(value) }, () => makeToken(kind, 'start'))
}

export function walletValue(tokens) {
  return tokens.reduce((sum, t) => (t.removed ? sum : sum + (t.kind === 'cash' ? 1 : -1)), 0)
}

/** Cards still in play: not taken away, not yet matched into a 0-pair. */
export function freeTokens(tokens) {
  return tokens.filter((t) => !t.removed && !t.pairId)
}

/** True while a cash and a debt card could still be matched into a 0-pair. */
export function canPairMore(tokens) {
  const free = freeTokens(tokens)
  return free.some((t) => t.kind === 'cash') && free.some((t) => t.kind === 'debt')
}

/** Matches `id` with any free card of the other kind; unchanged if there is none. */
export function pairToken(tokens, id) {
  const token = tokens.find((t) => t.id === id)
  if (!token || token.removed || token.pairId) return tokens
  const partner = freeTokens(tokens).find((t) => t.kind !== token.kind)
  if (!partner) return tokens
  const pairId = `p${token.id}`
  return tokens.map((t) => (t.id === token.id || t.id === partner.id ? { ...t, pairId } : t))
}

export function unpair(tokens, pairId) {
  return tokens.map((t) => (t.pairId === pairId ? { ...t, pairId: null } : t))
}

/** "(+3)", "(−3)" or "0" — the textbook writes signed numbers in brackets. */
export function formatSigned(n) {
  if (n === 0) return '0'
  return n > 0 ? `(+${n})` : `(−${-n})`
}

/** "+3", "−3" or "0" — an amount in a sentence ("−3 Ft"), no brackets. */
export function formatAmount(n) {
  if (n === 0) return '0'
  return n > 0 ? `+${n}` : `−${-n}`
}

/** Reads a typed signed answer: "+3", "3", "-3", "−3", "(−3)", "0". */
export function parseSigned(text) {
  const cleaned = text.replace(/[\s()]/g, '').replace(/[−–]/g, '-')
  return /^[+-]?\d+$/.test(cleaned) ? Number(cleaned) : null
}

// --- The four operation games -----------------------------------------
// Each game is an operation with a sign; its cases follow the textbook's
// order of examples (only the order and the kind of case — the numbers
// are random every time). A case returns { a, b }: the task is
// a <op> (<sign> b), with b > 0.

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1))

export const OPERATION_GAMES = {
  'add-positive': {
    title: 'Pozitív szám hozzáadása',
    op: '+',
    sign: 1,
    rule: 'Pozitív szám hozzáadásakor készpénzkártyákat teszünk a pénztárcába.',
    action: (b) => `Tegyél ${b} készpénzkártyát a pénztárcába a bankból!`,
    cases: [
      () => ({ a: randomInt(1, 5), b: randomInt(1, 4) }),
      () => {
        const k = randomInt(1, 4)
        return { a: -k, b: randomInt(k + 1, k + 4) }
      },
      () => {
        const k = randomInt(2, 5)
        return { a: -k, b: k }
      },
      () => {
        const k = randomInt(3, 7)
        return { a: -k, b: randomInt(1, k - 1) }
      },
    ],
  },
  'subtract-positive': {
    title: 'Pozitív szám kivonása',
    op: '−',
    sign: 1,
    rule: 'Pozitív szám kivonásakor készpénzkártyákat veszünk el a pénztárcából.',
    action: (b) => `Vegyél el ${b} készpénzkártyát a pénztárcából!`,
    cases: [
      () => {
        const a = randomInt(3, 6)
        return { a, b: randomInt(1, a - 1) }
      },
      () => {
        const a = randomInt(2, 5)
        return { a, b: a }
      },
      () => {
        const a = randomInt(1, 4)
        return { a, b: randomInt(a + 1, a + 3) }
      },
      () => ({ a: -randomInt(1, 3), b: randomInt(1, 4) }),
    ],
  },
  'add-negative': {
    title: 'Negatív szám hozzáadása',
    op: '+',
    sign: -1,
    rule: 'Negatív szám hozzáadásakor adósságkártyákat teszünk a pénztárcába.',
    action: (b) => `Tegyél ${b} adósságkártyát a pénztárcába a bankból!`,
    cases: [
      () => ({ a: -randomInt(1, 5), b: randomInt(1, 4) }),
      () => {
        const a = randomInt(1, 3)
        return { a, b: randomInt(a + 1, a + 4) }
      },
      () => {
        const a = randomInt(2, 5)
        return { a, b: a }
      },
    ],
  },
  'subtract-negative': {
    title: 'Negatív szám kivonása',
    op: '−',
    sign: -1,
    rule: 'Negatív szám kivonásakor adósságkártyákat veszünk el a pénztárcából.',
    action: (b) => `Vegyél el ${b} adósságkártyát a pénztárcából!`,
    cases: [
      () => {
        const k = randomInt(3, 6)
        return { a: -k, b: randomInt(1, k - 1) }
      },
      () => {
        const k = randomInt(2, 5)
        return { a: -k, b: k }
      },
      () => {
        const k = randomInt(1, 4)
        return { a: -k, b: randomInt(k + 1, k + 3) }
      },
      () => ({ a: randomInt(1, 3), b: randomInt(1, 4) }),
    ],
  },
}

/** The exact answer of a game's task: a ± (sign · b). */
export function operationResult(game, { a, b }) {
  const second = game.sign * b
  return game.op === '+' ? a + second : a - second
}

/**
 * Whether the student did the operation itself with the cards — not
 * just reached the right total some other way. Adding means the right
 * number of the right kind of card came from the bank; subtracting
 * means that many cards of the right kind were taken away (0-pairs from
 * the bank are fine: they don't change the wallet's value).
 */
export function isOperationDone(game, b, tokens) {
  const kind = game.sign > 0 ? 'cash' : 'debt'
  if (game.op === '+') {
    const added = tokens.filter((t) => t.origin === 'added')
    return added.length === b && added.every((t) => t.kind === kind)
  }
  const removed = tokens.filter((t) => t.removed)
  return removed.length === b && removed.every((t) => t.kind === kind)
}
