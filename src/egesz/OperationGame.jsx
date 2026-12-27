import { useState } from 'react'
import {
  OPERATION_GAMES,
  canPairMore,
  formatAmount,
  formatSigned,
  isOperationDone,
  makeToken,
  operationResult,
  pairToken,
  parseSigned,
  tokensForValue,
  unpair,
} from '../utils/moneyCards'
import { useScore } from '../hooks/useScore'
import { Bank, MoneyToken, Wallet } from '../components/MoneyCards/MoneyCards'
import ScoreDisplay from '../components/ScoreDisplay/ScoreDisplay'
import FeedbackPill from '../components/FeedbackPill/FeedbackPill'
import './Egesz.css'

function newRound(game, caseIndex) {
  const problem = game.cases[caseIndex]()
  return {
    caseIndex,
    problem,
    tokens: tokensForValue(problem.a),
    phase: 'operate',
    opMessage: null,
    opMistake: false,
    sign: '+',
    answer: '',
    result: null,
  }
}

/**
 * One of the four operation games of "A nagy pénzszerzés". A round:
 * the wallet starts out holding the first number; the student does the
 * operation with the cards (bank → wallet for adding, taking cards away
 * for subtracting, asking the bank for 0-pairs when there aren't enough
 * to take); then matches cash and debt cards into 0-pairs until only one
 * kind is left, and types the result. Rounds go through the game's cases
 * in the textbook's order, then start over.
 */
function OperationGame({ gameId }) {
  const game = OPERATION_GAMES[gameId]
  const [round, setRound] = useState(() => newRound(game, 0))
  const { correct, total, recordAttempt, reset: resetScore } = useScore()

  const { problem, tokens, phase } = round
  const isAdding = game.op === '+'
  const moveKind = game.sign > 0 ? 'cash' : 'debt'
  const expected = operationResult(game, problem)
  const exercise = `${formatSigned(problem.a)} ${game.op} ${formatSigned(game.sign * problem.b)}`
  const update = (changes) => setRound((prev) => ({ ...prev, ...(typeof changes === 'function' ? changes(prev) : changes) }))

  const addFromBank = (kind, origin = 'added') => update((prev) => ({ tokens: [...prev.tokens, makeToken(kind, origin)], opMessage: null }))
  const addZeroPair = () =>
    update((prev) => ({ tokens: [...prev.tokens, makeToken('cash', 'zero'), makeToken('debt', 'zero')], opMessage: null }))

  // Operate phase: adding games can take back a card they just added;
  // subtracting games take away (and can put back) cards of their kind.
  const canTapToken = (t) => {
    if (phase === 'operate') return isAdding ? t.origin === 'added' : t.kind === moveKind
    if (phase === 'pair') return !t.removed && !t.pairId
    return false
  }

  const handleTokenTap = (id) => {
    if (phase === 'operate') {
      update((prev) => ({
        tokens: isAdding
          ? prev.tokens.filter((t) => t.id !== id)
          : prev.tokens.map((t) => (t.id === id ? { ...t, removed: !t.removed } : t)),
        opMessage: null,
      }))
    } else if (phase === 'pair') {
      update((prev) => ({ tokens: pairToken(prev.tokens, id) }))
    }
  }

  const finishOperation = () => {
    if (isOperationDone(game, problem.b, tokens)) {
      update({ phase: 'pair', opMessage: null })
      return
    }
    const what = moveKind === 'cash' ? 'készpénzkártyát' : 'adósságkártyát'
    const hint = isAdding
      ? `${formatSigned(game.sign * problem.b)} hozzáadásához ${problem.b} ${what} kell betenned a bankból.`
      : `${formatSigned(game.sign * problem.b)} kivonásához ${problem.b} ${what} kell elvenned. Ha nincs elég, kérj a banktól 0-párt!`
    update({ opMessage: `Még nem jó: ${hint}`, opMistake: true })
  }

  const answerValue = round.answer.trim() === '' ? null : parseSigned(`${round.sign}${round.answer}`)

  const check = () => {
    const ok = answerValue === expected
    update({ result: { ok } })
    recordAttempt(ok && !round.opMistake)
  }

  const next = () => setRound(newRound(game, (round.caseIndex + 1) % game.cases.length))

  const pairingDone = !canPairMore(tokens)

  return (
    <div className="egesz-task">
      <header className="egesz-header">
        <div>
          <h1>{game.title}</h1>
          <a href="?view=egesz">← Vissza A nagy pénzszerzéshez</a>
        </div>
        <ScoreDisplay correct={correct} total={total} />
      </header>

      <p className="egesz-rule">
        <MoneyToken kind="cash" small /> 1 Ft készpénz (+1) · <MoneyToken kind="debt" small /> 1 Ft adósság (−1) ·{' '}
        {game.rule}
      </p>

      <p className="egesz-exercise">
        {round.caseIndex + 1}. feladattípus / {game.cases.length}: <strong>{exercise} = ?</strong>
      </p>

      <section className="egesz-step">
        <h2>1. Végezd el a műveletet a kártyákkal!</h2>
        <p className="egesz-hint">
          A pénztárcában most {formatAmount(problem.a)} Ft van. {game.action(problem.b)}{' '}
          {!isAdding && 'Koppints az elvenni kívánt kártyára.'}
        </p>
        {phase === 'operate' && (
          <Bank
            onAddCash={isAdding && moveKind === 'cash' ? () => addFromBank('cash') : undefined}
            onAddDebt={isAdding && moveKind === 'debt' ? () => addFromBank('debt') : undefined}
            onZeroPair={isAdding ? undefined : addZeroPair}
          />
        )}
        <Wallet
          tokens={tokens}
          canTapToken={canTapToken}
          onTokenTap={handleTokenTap}
          onPairTap={phase === 'pair' ? (pairId) => update((prev) => ({ tokens: unpair(prev.tokens, pairId) })) : undefined}
        />
        {phase === 'operate' && (
          <div className="egesz-actions">
            <button type="button" onClick={finishOperation}>
              Kész a művelet
            </button>
            {round.opMessage && <FeedbackPill ok={false}>{round.opMessage}</FeedbackPill>}
          </div>
        )}
      </section>

      {phase !== 'operate' && (
        <section className="egesz-step">
          <h2>2. Párosítsd a kártyákat, és olvasd le az eredményt!</h2>
          <p className="egesz-hint">
            Egy készpénz- és egy adósságkártya együtt 0 Ft. Koppints egy kártyára, és párba kerül egy ellenkező
            kártyával. Addig párosíts, amíg csak egyféle kártya marad.
          </p>
          {pairingDone && (
            <div className="egesz-answer">
              <span className="egesz-answer-expression">{exercise} =</span>
              <div className="egesz-sign" role="group" aria-label="Előjel">
                {['+', '−'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={round.sign === s}
                    className={round.sign === s ? 'is-selected' : ''}
                    onClick={() => update({ sign: s })}
                    disabled={round.result !== null}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Eredmény"
                value={round.answer}
                onChange={(e) => update({ answer: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && answerValue !== null && round.result === null) check()
                }}
                disabled={round.result !== null}
                autoFocus
              />
              <span>Ft</span>
            </div>
          )}
          <div className="egesz-actions">
            {round.result === null ? (
              <button type="button" onClick={check} disabled={!pairingDone || answerValue === null}>
                Ellenőrzés
              </button>
            ) : (
              <button type="button" onClick={next}>
                Következő feladat
              </button>
            )}
            {round.result && (
              <FeedbackPill ok={round.result.ok}>
                {round.result.ok
                  ? `Helyes! ${exercise} = ${formatSigned(expected)}`
                  : `Nem jó — ${exercise} = ${formatSigned(expected)}`}
              </FeedbackPill>
            )}
          </div>
        </section>
      )}

      {total > 0 && (
        <button type="button" className="egesz-reset-score" onClick={resetScore}>
          Pontszám visszaállítása
        </button>
      )}
    </div>
  )
}

export default OperationGame
