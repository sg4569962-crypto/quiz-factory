import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTopTopics } from '../api.js'

export default function Topics() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setError('')
    getTopTopics().then(setData).catch(e => setError(e.message))
  }, [attempt])

  if (error) return <div className="error">Не удалось загрузить темы: {error}. <button onClick={() => setAttempt(attempt + 1)}>Повторить</button></div>
  if (!data) return <p>Загружаем популярные темы…</p>
  return (
    <>
      <h1>Что сейчас читают</h1>
      <p>Тема тем популярнее, чем больше просмотров у статьи в русской Википедии за {data.date}. <a href={data.source} target="_blank" rel="noreferrer">Данные Wikimedia</a></p>
      {data.topics.length === 0 && <p>За эту дату тем нет.</p>}
      <ul className="grid">
        {data.topics.map(t => (
          <li key={t.title}>
            <Link className="card" to={`/topic/${encodeURIComponent(t.title)}`}>
              <b>{t.title}</b><span>{t.views.toLocaleString('ru-RU')} просмотров</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
