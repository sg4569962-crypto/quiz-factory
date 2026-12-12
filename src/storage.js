const KEY = 'quiz-factory'
const readAll = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
export const loadTopic = title => readAll()[title]
export const saveTopic = (title, data) => localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [title]: data }))

// Адаптация: уровень каждого опросника (1–3) и статистика ответов по вопросам
const ADAPT = 'quiz-factory-adapt'
export const loadAdapt = () => {
  try { return JSON.parse(localStorage.getItem(ADAPT)) || { levels: {}, stats: {} } } catch { return { levels: {}, stats: {} } }
}
export const saveAdapt = data => localStorage.setItem(ADAPT, JSON.stringify(data))
export const resetAdapt = () => { localStorage.removeItem(ADAPT); localStorage.removeItem('quiz-factory-progress') }

// История прохождений хранится отдельно: сброс адаптации её не удаляет
const ATTEMPTS = 'quiz-factory-attempts'
export const loadAttempts = key => {
  try { return (JSON.parse(localStorage.getItem(ATTEMPTS)) || []).filter(a => a.key === key) } catch { return [] }
}
export function saveAttempt(attempt) {
  let all = []
  try { all = JSON.parse(localStorage.getItem(ATTEMPTS)) || [] } catch { /* повреждённую историю начинаем заново */ }
  localStorage.setItem(ATTEMPTS, JSON.stringify([...all, attempt].slice(-200)))
}
export function removeTopic(title) {
  const all = readAll(); delete all[title]
  localStorage.setItem(KEY, JSON.stringify(all))
  const adapt = loadAdapt()
  for (const map of [adapt.levels, adapt.stats]) Object.keys(map).filter(k => k.startsWith(`${title}/`)).forEach(k => delete map[k])
  saveAdapt(adapt)
}

// Незаконченные прохождения
const PROGRESS = 'quiz-factory-progress'
const readProgress = () => { try { return JSON.parse(localStorage.getItem(PROGRESS)) || {} } catch { return {} } }
export const loadProgress = key => readProgress()[key]
export function saveProgress(key, value) {
  const all = readProgress()
  if (value) all[key] = value; else delete all[key]
  localStorage.setItem(PROGRESS, JSON.stringify(all))
}
