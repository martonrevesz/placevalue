import { useState } from 'react'
import {
  formatAmount,
  makeToken,
  pairToken,
  parseSigned,
  unpair,
  walletValue,
} from '../utils/moneyCards'
import { useScore } from '../hooks/useScore'
import { Bank, MoneyToken, Wallet } from '../components/MoneyCards/MoneyCards'
import ScoreDisplay from '../components/ScoreDisplay/ScoreDisplay'
import FeedbackPill from '../components/FeedbackPill/FeedbackPill'
import './Egesz.css'

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1))
const cards = (cash, debt) => [
  ...Array.from({ length: cash }, () => makeToken('cash', 'start')),
  ...Array.from({ length: debt }, () => makeToken('debt', 'start')),
]

// The concept checks, in order: read a wallet of one kind, then mixed
// ones (positive, negative, zero), then build a value, then build one in
// a less obvious way, then the 0-pair question that the subtraction
// games rely on. Numbers are random; the order is fixed.
const STEPS = [
  () => {
    const n = randomInt(2, 5)
    return { type: 'read', prompt: 'Mennyi pénze van ennek a játékosnak?', tokens: cards(n, 0) }
  },
  () => {
    const n = randomInt(2, 5)
    return { type: 'read', prompt: 'Mennyi pénze van ennek a játékosnak?', tokens: cards(0, n) }
  },
  () => {
    const debt = randomInt(1, 3)
    return { type: 'read', prompt: 'Mennyi a vagyona? (Segíthet, ha párosítod a kártyákat.)', tokens: cards(debt + randomInt(1, 3), debt) }
  },
  () => {
    const cash = randomInt(1, 3)
    return { type: 'read', prompt: 'Mennyi a vagyona? (Segíthet, ha párosítod a kártyákat.)', tokens: cards(cash, cash + randomInt(1, 3)) }
  },
  () => {
    const n = randomInt(2, 4)
    return { type: 'read', prompt: 'Mennyi a vagyona?', tokens: cards(n, n) }
  },
  () => ({ type: 'build', target: -randomInt(2, 4), needsDebtAndCash: false, tokens: [] }),
  () => ({ type: 'build', target: randomInt(1, 3), needsDebtAndCash: true, tokens: [] }),
  () => {
    const value = randomInt(-3, 3) || 2
    return {
      type: 'zero',
      prompt: `Ebben a pénztárcában ${formatAmount(value)} Ft van. Ha teszünk bele egy 0-párt (egy készpénz- és egy adósságkártyát), megváltozik a vagyona?`,
      tokens: value > 0 ? cards(value, 0) : cards(0, -value),
    }
  },
]

function newStep(index) {
  return { index, ...STEPS[index](), sign: '+', answer: '', choice: null, result: null }
}

/**
 * The introduction to "A nagy pénzszerzés": what cash and debt cards
 * mean, then a fixed sequence of checks that the idea is understood —
 * reading a wallet's value, building a value with cards, and seeing that
 * a 0-pair changes nothing — before any adding or subtracting.
 */
function IntroGame() {
  const [step, setStep] = useState(() => newStep(0))
  const { correct, total, recordAttempt, reset: resetScore } = useScore()

  const update = (changes) => setStep((prev) => ({ ...prev, ...(typeof changes === 'function' ? changes(prev) : changes) }))
  const isChecked = step.result !== null
  const value = walletValue(step.tokens)

  const answerValue = step.answer.trim() === '' ? null : parseSigned(`${step.sign}${step.answer}`)

  const check = () => {
    let ok
    let message
    if (step.type === 'read') {
      ok = answerValue === value
      message = ok ? `Helyes! A vagyona ${formatAmount(value)} Ft.` : `Nem jó — a vagyona ${formatAmount(value)} Ft.`
    } else if (step.type === 'build') {
      const hasBoth = step.tokens.some((t) => t.kind === 'cash') && step.tokens.some((t) => t.kind === 'debt')
      ok = value === step.target && (!step.needsDebtAndCash || hasBoth)
      message = ok
        ? 'Helyes!'
        : value !== step.target
          ? `Nem jó — a pénztárcában most ${formatAmount(value)} Ft van, nem ${formatAmount(step.target)} Ft.`
          : 'Az érték jó, de legyen benne adósságkártya is!'
    } else {
      ok = step.choice === 'no'
      message = ok
        ? 'Helyes! A 0-pár együtt 0 Ft, ezért a vagyon nem változik.'
        : 'Nem jó — a 0-pár együtt 0 Ft (+1 és −1), ezért a vagyon nem változik.'
    }
    // Show it, too: the pair goes into the wallet and the value stays.
    const shown =
      step.type === 'zero'
        ? { tokens: [...step.tokens, makeToken('cash', 'zero'), makeToken('debt', 'zero')] }
        : {}
    update({ ...shown, result: { ok, message } })
    recordAttempt(ok)
  }

  const next = () => setStep(newStep((step.index + 1) % STEPS.length))

  const canCheck =
    step.type === 'read' ? answerValue !== null : step.type === 'build' ? step.tokens.length > 0 : step.choice !== null

  return (
    <div className="egesz-task">
      <header className="egesz-header">
        <div>
          <h1>Bevezető: készpénz és adósság</h1>
          <a href="?view=egesz">← Vissza A nagy pénzszerzéshez</a>
        </div>
        <ScoreDisplay correct={correct} total={total} />
      </header>

      <section className="egesz-explain">
        <p>A játékban a vagyont kártyákkal tartjuk számon:</p>
        <ul>
          <li>
            <MoneyToken kind="cash" small /> <strong>készpénzkártya</strong>: 1 Ft-unk van, ez <strong>+1</strong>.
          </li>
          <li>
            <MoneyToken kind="debt" small /> <strong>adósságkártya</strong>: 1 Ft-tal tartozunk, ez <strong>−1</strong>.
          </li>
          <li>
            <MoneyToken kind="cash" small />
            <MoneyToken kind="debt" small /> egy készpénz- és egy adósságkártya együtt <strong>0 Ft</strong> — ha
            kifizetjük az adósságot, nem marad semmi. Ez a <strong>0-pár</strong>.
          </li>
        </ul>
        <p>A vagyon tehát: a készpénzkártyák száma, mínusz az adósságkártyák száma.</p>
      </section>

      <p className="egesz-exercise">
        {step.index + 1}. kérdés / {STEPS.length}
      </p>

      <section className="egesz-step">
        {step.type === 'build' ? (
          <>
            <h2>
              Rakd ki a pénztárcába ezt a vagyont: {formatAmount(step.target)} Ft
              {step.needsDebtAndCash && ', úgy, hogy adósságkártya is legyen benne'}!
            </h2>
            <p className="egesz-hint">A bankból kérhetsz kártyát; egy kártyára koppintva visszaadhatod.</p>
            {!isChecked && (
              <Bank
                onAddCash={() => update((prev) => ({ tokens: [...prev.tokens, makeToken('cash', 'added')] }))}
                onAddDebt={() => update((prev) => ({ tokens: [...prev.tokens, makeToken('debt', 'added')] }))}
              />
            )}
            <Wallet
              tokens={step.tokens}
              canTapToken={() => !isChecked}
              onTokenTap={(id) => update((prev) => ({ tokens: prev.tokens.filter((t) => t.id !== id) }))}
            />
          </>
        ) : (
          <>
            <h2>{step.prompt}</h2>
            {step.type === 'read' && (
              <p className="egesz-hint">Egy kártyára koppintva párba teheted egy ellenkező kártyával (0-pár).</p>
            )}
            <Wallet
              tokens={step.tokens}
              canTapToken={(t) => step.type === 'read' && !isChecked && !t.pairId}
              onTokenTap={(id) => update((prev) => ({ tokens: pairToken(prev.tokens, id) }))}
              onPairTap={
                step.type === 'read' && !isChecked
                  ? (pairId) => update((prev) => ({ tokens: unpair(prev.tokens, pairId) }))
                  : undefined
              }
            />
          </>
        )}

        {step.type === 'read' && (
          <div className="egesz-answer">
            <span className="egesz-answer-expression">Vagyon =</span>
            <div className="egesz-sign" role="group" aria-label="Előjel">
              {['+', '−'].map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={step.sign === s}
                  className={step.sign === s ? 'is-selected' : ''}
                  onClick={() => update({ sign: s })}
                  disabled={isChecked}
                >
                  {s}
                </button>
              ))}
            </div>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Vagyon"
              value={step.answer}
              onChange={(e) => update({ answer: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canCheck && !isChecked) check()
              }}
              disabled={isChecked}
            />
            <span>Ft</span>
          </div>
        )}

        {step.type === 'zero' && (
          <div className="egesz-choice" role="group" aria-label="Válasz">
            {[
              { id: 'yes', label: 'Igen, megváltozik' },
              { id: 'no', label: 'Nem változik' },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={step.choice === option.id}
                className={step.choice === option.id ? 'is-selected' : ''}
                onClick={() => update({ choice: option.id })}
                disabled={isChecked}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        <div className="egesz-actions">
          {!isChecked ? (
            <button type="button" onClick={check} disabled={!canCheck}>
              Ellenőrzés
            </button>
          ) : (
            <button type="button" onClick={next}>
              {step.index === STEPS.length - 1 ? 'Újra az elejéről' : 'Következő kérdés'}
            </button>
          )}
          {isChecked && <FeedbackPill ok={step.result.ok}>{step.result.message}</FeedbackPill>}
        </div>
      </section>

      {total > 0 && (
        <button type="button" className="egesz-reset-score" onClick={resetScore}>
          Pontszám visszaállítása
        </button>
      )}
    </div>
  )
}

export default IntroGame
