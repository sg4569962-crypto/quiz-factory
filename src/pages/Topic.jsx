import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getMaterials } from '../api.js'
import { generateQuizzes } from '../generate.js'
import { loadTopic, saveTopic, removeTopic } from '../storage.js'

export default function Topic() {
  const { title } = useParams()
  const [data, setData] = useState(() => loadTopic(title))
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (loadTopic(title)) return
    setError('')
    getMaterials(title)
      .then(materials => setData({ materials, quizzes: null }))
      .catch(e => setError(`Этап «загрузка материалов»: ${e.message}`))
  }, [title, attempt])

  function create() {
    try {
      const next = { ...data, quizzes: generateQuizzes(data.materials) }
      saveTopic(title, next)
      setData(next); setError('')
    } catch (e) { setError(`Этап «создание опросников»: ${e.message}`) }
  }

  function reload() {
    if (!confirm('Загрузить материалы заново? Правки и статусы этой темы будут удалены.')) return
    removeTopic(title); setData(null); setError(''); setAttempt(attempt + 1)
  }

  if (!data) return error
    ? <div className="error">{error} <button onClick={() => setAttempt(attempt + 1)}>Повторить</button></div>
    : <p>Загружаем материалы…</p>

  return (
    <>
      <h1>{title}</h1>
      {error && <p className="error">{error} <button onClick={create}>Повторить</button></p>}
      {data.quizzes
        ? <ul className="grid">{data.quizzes.map(q => (
            <li key={q.id} className="card">
              <b>{q.name}</b>
              <span>{q.how}</span>
              {q.questions.length
                ? <><span className="status">{q.status}</span>
                    <p><Link to={`/play/${encodeURIComponent(title)}/${q.id}`}>Играть</Link> <Link to={`/edit/${encodeURIComponent(title)}/${q.id}`}>Редактировать</Link></p></>
                : <span>Нет картинок для вопросов</span>}
            </li>))}
          </ul>
        : <button onClick={create}>Создать 5 опросников</button>}
      <button onClick={reload}>Загрузить материалы заново</button>
      <h2>Исходные материалы</h2>
      {data.materials.length === 0 && <p>Подходящих статей не нашлось. Выберите другую тему.</p>}
      {data.materials.map(m => (
        <details key={m.url}>
          <summary>{m.title}</summary>
          <p>{m.text}</p>
          <a href={m.url} target="_blank" rel="noreferrer">Открыть статью</a>
        </details>
      ))}
    </>
  )
}
