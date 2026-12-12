import { useState } from 'react'

export default function Picture({ src }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <p className="error">Картинка не загрузилась. <button onClick={() => setFailed(false)}>Повторить</button></p>
  return <img src={src} alt="Картинка к вопросу" onError={() => setFailed(true)} />
}
