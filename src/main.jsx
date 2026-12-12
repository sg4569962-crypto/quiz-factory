import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Topics from './pages/Topics.jsx'
import Topic from './pages/Topic.jsx'
import Play from './pages/Play.jsx'
import Edit from './pages/Edit.jsx'
import { resetAdapt } from './storage.js'
import './App.css'

createRoot(document.getElementById('root')).render(
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <header>
      <Link to="/">Фабрика опросников</Link>
      <button onClick={() => { if (confirm('Сбросить уровни и статистику? Опросники и правки останутся.')) { resetAdapt(); location.reload() } }}>Сбросить адаптацию</button>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<Topics />} />
        <Route path="/topic/:title" element={<Topic />} />
        <Route path="/edit/:title/:quizId" element={<Edit />} />
        <Route path="/play/:title/:quizId" element={<Play />} />
      </Routes>
    </main>
  </BrowserRouter>
)
