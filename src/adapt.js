import { loadAdapt, saveAdapt, saveAttempt } from './storage.js'

export const START = { level: 2, reason: 'начальный уровень, ответов ещё нет' }
const rate = s => (s ? s.right / s.total : 0.5)

// Уровень задаёт число вариантов (level + 1) и порядок вопросов. Факты не меняются.
export function plan(key, questions) {
  const { levels, stats } = loadAdapt()
  const { level, reason } = levels[key] ?? START
  const list = questions.map(q => {
    let wrong = 0
    const shown = q.options.map((_, i) => i).filter(i => q.edited || i === q.correct || wrong++ < level)
    return { ...q, shown, rate: rate(stats[`${key}/${q.id}`]) }
  })
  // уровень 1: сначала лёгкие, уровень 3: сначала трудные
  if (level !== 2) list.sort((a, b) => (level === 1 ? b.rate - a.rate : a.rate - b.rate))
  return { level, reason, list }
}

export function record(key, list, answers) {
  const data = loadAdapt()
  let score = 0
  list.forEach((q, i) => {
    const ok = q.correct === answers[i]
    const s = data.stats[`${key}/${q.id}`] ?? { right: 0, total: 0 }
    data.stats[`${key}/${q.id}`] = { right: s.right + ok, total: s.total + 1 }
    score += ok
  })
  const old = data.levels[key]?.level ?? START.level
  const share = score / list.length
  const level = share >= 0.8 ? Math.min(3, old + 1) : share <= 0.4 ? Math.max(1, old - 1) : old
  data.levels[key] = { level, reason: `последний результат ${score} из ${list.length}, уровень ${old} → ${level}` }
  saveAdapt(data)
  saveAttempt({
    key, date: new Date().toISOString(), level: old, score, total: list.length,
    answers: list.map((q, i) => ({ question: q.prompt, chosen: q.options[answers[i]], correct: q.options[q.correct] })),
  })
}
