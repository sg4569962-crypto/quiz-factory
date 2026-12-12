import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Picture from '../Picture.jsx'
import Sources from '../Sources.jsx'
import { loadTopic, loadAttempts, loadProgress, saveProgress } from '../storage.js'
import { plan, record } from '../adapt.js'

export default function Play() {
  const { title, quizId } = useParams()
  const quiz = loadTopic(title)?.quizzes?.find(q => q.id === quizId)
  const key = `${title}/${quizId}`
  const sig = JSON.stringify(quiz?.questions) // после правки старый черновик прохождения не подходит
  const [start] = useState(() => {
    const saved = loadProgress(key)
    return saved?.sig === sig ? saved : { game: quiz && plan(key, quiz.questions), answers: [] }
  })
  const [game, setGame] = useState(start.game)
  const [answers, setAnswers] = useState(start.answers)
  const [picked, setPicked] = useState(null)
  const back = <Link to={`/topic/${encodeURIComponent(title)}`}>Вернуться к теме</Link>

  if (!game || !game.list.length) return <p>Опросник не найден. {back}</p>
  const { list, level, reason } = game

  function answer(i) {
    const next = [...answers, i]
    if (next.length === list.length) { record(key, list, next); saveProgress(key, null) }
    else saveProgress(key, { sig, game, answers: next })
    setPicked(i)
  }

  if (answers.length === list.length) {
    const score = list.filter((q, i) => q.correct === answers[i]).length
    const after = plan(key, quiz.questions)
    return (
      <>
        <h1 className="score">{score} из {list.length}</h1>
        <h2 className="score">{score === list.length ? 'Безошибочно!' : score * 2 >= list.length ? 'Хороший результат' : 'Есть что повторить'}</h2>
        <p className="note">Адаптация: {after.reason}.</p>
        {list.map((q, i) => (
          <article key={q.id} className={q.correct === answers[i] ? 'right' : 'wrong'}>
            <p>{q.prompt}</p>
            <p>Ваш ответ: {q.options[answers[i]]}. Правильный: {q.options[q.correct]}.</p>
            <Sources q={q} />
          </article>
        ))}
        <button onClick={() => { setGame(after); setAnswers([]) }}>Пройти ещё раз</button> {back}
        <h2>История прохождений</h2>
        {loadAttempts(key).reverse().map(a => (
          <details key={a.date}>
            <summary>{new Date(a.date).toLocaleString('ru-RU')}: {a.score} из {a.total}, уровень {a.level}</summary>
            {a.answers.map((x, i) => <p key={i}>{x.question} Ответ: {x.chosen}. Правильный: {x.correct}.</p>)}
          </details>
        ))}
      </>
    )
  }

  const q = list[answers.length]
  const done = picked === null ? answers : [...answers, picked]
  let streak = 0
  while (streak < done.length && list[done.length - 1 - streak].correct === done[done.length - 1 - streak]) streak++
  const mark = i => picked === null ? '' : i === q.correct ? 'good' : i === picked ? 'bad' : ''

  return (
    <div className="stage">
      <p>{quiz.name}: вопрос {answers.length + 1} из {list.length}{streak > 1 && <b className="streak">🔥 {streak} подряд</b>}</p>
      <progress value={done.length} max={list.length} />
      <p className="note">Уровень {level} из 3 ({reason}). Исправленные редактором вопросы показываются со всеми вариантами.</p>
      {q.image && <Picture key={q.id} src={q.image} />}
      {q.nonFree && <p className="note">Изображение с ограничениями на использование, проверьте права перед публикацией.</p>}
      <h2>{q.prompt}</h2>
      <div className="options">
        {q.shown.map(i => <button key={i} className={mark(i)} disabled={picked !== null} onClick={() => answer(i)}>{q.options[i]}</button>)}
      </div>
      {picked !== null && <p role="status">{picked === q.correct ? '✅ Верно! ' : '❌ Мимо. '}
        <button className="main" onClick={() => { setAnswers(done); setPicked(null) }}>Дальше</button></p>}
    </div>
  )
}
