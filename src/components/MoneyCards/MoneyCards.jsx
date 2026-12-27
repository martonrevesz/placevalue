import { freeTokens } from '../../utils/moneyCards'
import './MoneyCards.css'

/**
 * A single money card: a red disc for 1 Ft cash (+1), a blue square for
 * 1 Ft debt (−1), as in the textbook. Shape differs too, not just color.
 */
export function MoneyToken({ kind, removed = false, small = false }) {
  return (
    <span
      className={['money-token', `money-token-${kind}`, removed && 'is-removed', small && 'is-small']
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    />
  )
}

/**
 * The bank: where cards come from. Each button is optional, so a game
 * only offers the moves its operation is about (e.g. no "+ adósság" in
 * the positive-addition game).
 */
export function Bank({ onAddCash, onAddDebt, onZeroPair, disabled = false }) {
  return (
    <div className="money-bank">
      <span className="money-bank-title">Bank</span>
      {onAddCash && (
        <button type="button" onClick={onAddCash} disabled={disabled}>
          <MoneyToken kind="cash" small /> + készpénz
        </button>
      )}
      {onAddDebt && (
        <button type="button" onClick={onAddDebt} disabled={disabled}>
          <MoneyToken kind="debt" small /> + adósság
        </button>
      )}
      {onZeroPair && (
        <button type="button" onClick={onZeroPair} disabled={disabled}>
          <MoneyToken kind="cash" small />
          <MoneyToken kind="debt" small /> 0-pár kérése
        </button>
      )}
    </div>
  )
}

/**
 * The wallet: cash cards in one row, debt cards in another (so they're
 * easy to count), cards taken away struck through in place, and the
 * 0-pairs the student matched up set apart with "= 0" under each.
 *
 * `onTokenTap(id)` is called for a tap on a card for which
 * `canTapToken(token)` is true; `onPairTap(pairId)` for a tap on a pair
 * (to undo it). Which taps mean what — take away, put back, match — is
 * the task's business.
 */
export function Wallet({ tokens, canTapToken = () => false, onTokenTap, onPairTap, highlightKind = null }) {
  const inRows = tokens.filter((t) => !t.pairId)
  const pairs = []
  tokens.forEach((t) => {
    if (!t.pairId) return
    let pair = pairs.find((p) => p.id === t.pairId)
    if (!pair) {
      pair = { id: t.pairId, tokens: [] }
      pairs.push(pair)
    }
    pair.tokens.push(t)
  })

  const renderToken = (t) => {
    const tappable = canTapToken(t)
    return (
      <button
        key={t.id}
        type="button"
        className={['money-slot', tappable && 'is-tappable', highlightKind === t.kind && !t.removed && 'is-hinted']
          .filter(Boolean)
          .join(' ')}
        disabled={!tappable}
        onClick={() => onTokenTap?.(t.id)}
        aria-label={`${t.kind === 'cash' ? 'készpénz' : 'adósság'}${t.removed ? ', elvéve' : ''}`}
      >
        <MoneyToken kind={t.kind} removed={t.removed} />
      </button>
    )
  }

  const cash = inRows.filter((t) => t.kind === 'cash')
  const debt = inRows.filter((t) => t.kind === 'debt')

  return (
    <div className="money-wallet">
      <span className="money-wallet-title">Pénztárca</span>
      <div className="money-row">
        <span className="money-row-label">Készpénz</span>
        <div className="money-row-cards">
          {cash.length ? cash.map(renderToken) : <span className="money-empty">nincs</span>}
        </div>
      </div>
      <div className="money-row">
        <span className="money-row-label">Adósság</span>
        <div className="money-row-cards">
          {debt.length ? debt.map(renderToken) : <span className="money-empty">nincs</span>}
        </div>
      </div>
      {pairs.length > 0 && (
        <div className="money-row">
          <span className="money-row-label">0-párok</span>
          <div className="money-row-cards">
            {pairs.map((pair) => (
              <button
                key={pair.id}
                type="button"
                className="money-pair"
                disabled={!onPairTap}
                onClick={() => onPairTap?.(pair.id)}
                aria-label="0-pár, 0 Ft"
              >
                <span className="money-pair-cards">
                  {pair.tokens.map((t) => (
                    <MoneyToken key={t.id} kind={t.kind} />
                  ))}
                </span>
                <span className="money-pair-label">= 0</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <span className="money-sr-count" aria-live="polite">
        {freeTokens(tokens).length} szabad kártya
      </span>
    </div>
  )
}
