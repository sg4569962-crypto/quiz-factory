export default function Sources({ q }) {
  const link = (url, text) => <a href={url} target="_blank" rel="noreferrer">{text}</a>
  return (
    <>
      {link(q.source.url, `Источник: ${q.source.title}`)}
      {q.source.fileUrl && link(q.source.fileUrl, 'Источник картинки')}
      {q.related?.length > 0 && <p className="note">Статьи, из которых взяты остальные варианты или утверждение: {q.related.map(r => <span key={r.url}>{link(r.url, r.title)}</span>)}</p>}
    </>
  )
}
