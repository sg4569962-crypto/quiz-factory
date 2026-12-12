import { useState } from 'react'
import Picture from '../Picture.jsx'
import Sources from '../Sources.jsx'
import { Link, useParams } from 'react-router-dom'
import { loadTopic, saveTopic, loadAdapt, saveAdapt } from '../storage.js'

export default function Edit() {
  const { title, quizId } = useParams()
  const [quiz, setQuiz] = useState(() => loadTopic(title)?.quizzes?.find(q => q.id === quizId))
  const [message, setMessage] = useState('')
  const [dirty, setDirty] = useState(false)
  if (!quiz) return <p>Опросник не найден. <Link to="/">К темам</Link></p>

  function change(id, patch) {
    setQuiz({ ...quiz, questions: quiz.questions.map(q => q.id === id ? { ...q, ...patch } : q) })
    setDirty(true); setMessage('Есть несохранённые правки')
  }

  function save(status) {
    const bad = quiz.questions.findIndex(q => !q.prompt.trim() || q.options.some(o => !o.trim()) || new Set(q.options.map(o => o.trim())).size < q.options.length)
    if (bad >= 0) return setMessage(`Не сохранено: в вопросе ${bad + 1} есть пустое поле или одинаковые варианты`)
    if (quiz.questions.some(q => !/^https?:\/\//.test(q.source.url))) return setMessage('Не сохранено: ссылка на источник должна начинаться с http')
    if (status === 'готов к публикации' && quiz.questions.some(q => q.edited || dirty) && !confirm('Источники подтверждают исправленные вопросы и ответы?')) return
    if (status === 'отредактирован' && !dirty) return setMessage('Изменений нет, статус не менялся')
    try {
      const topic = loadTopic(title)
      const old = topic.quizzes.find(q => q.id === quizId)
      const adapt = loadAdapt() // статистика исправленного вопроса больше не действительна
      quiz.questions.forEach(q => {
        if (JSON.stringify(q) !== JSON.stringify(old.questions.find(o => o.id === q.id))) delete adapt.stats[`${title}/${quizId}/${q.id}`]
      })
      const questions = quiz.questions.map(q => JSON.stringify(q) === JSON.stringify(old.questions.find(o => o.id === q.id)) ? q : { ...q, edited: true })
      const next = { ...quiz, questions, status }
      saveTopic(title, { ...topic, quizzes: topic.quizzes.map(q => q.id === quizId ? next : q) })
      saveAdapt(adapt)
      setQuiz(next); setDirty(false); setMessage(`Сохранено. Статус: ${status}`)
    } catch (e) { setMessage(`Не сохранено: ${e.message}`) }
  }

  return (
    <>
      <h1>Редактор: {quiz.name}</h1>
      <p><Link to={`/topic/${encodeURIComponent(title)}`}>Вернуться к теме</Link></p>
      <p className="note">Как созданы вопросы: {quiz.how}</p>
      {quiz.questions.map((q, n) => (
        <article key={q.id}>
          <label>Вопрос {n + 1}<textarea rows="3" value={q.prompt} onChange={e => change(q.id, { prompt: e.target.value })} /></label>
          {q.image && <Picture src={q.image} />}
          {q.nonFree && <p className="note">Изображение с ограничениями на использование.</p>}
          {q.options.map((o, i) => (
            <div className="row" key={i}>
              <input type="radio" name={q.id} aria-label="Правильный ответ" checked={q.correct === i} onChange={() => change(q.id, { correct: i })} />
              <input value={o} aria-label={`Вариант ${i + 1}`} onChange={e => change(q.id, { options: q.options.map((v, j) => j === i ? e.target.value : v) })} />
            </div>
          ))}
          <label>Название источника<input value={q.source.title} onChange={e => change(q.id, { source: { ...q.source, title: e.target.value, text: '' } })} /></label>
          <label>Ссылка на источник<input value={q.source.url} onChange={e => change(q.id, { source: { ...q.source, url: e.target.value, text: '' } })} /></label>
          <details><summary>Источник: {q.source.title}</summary><p>{q.source.text}</p><Sources q={q} /></details>
        </article>
      ))}
      <div className="bar">
        <button onClick={() => save('отредактирован')}>Сохранить правки</button>
        <button className="main" onClick={() => save('готов к публикации')}>Проверено, готов к публикации</button>
        <span role="status">{message || `Статус: ${quiz.status}`}{dirty && ' •'}</span>
      </div>
    </>
  )
}
