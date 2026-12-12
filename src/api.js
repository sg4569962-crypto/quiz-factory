async function getJson(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`сервер ответил кодом ${res.status}`)
  return res.json()
}

// Популярность = число просмотров статьи в русской Википедии за один день
export async function getTopTopics() {
  const day = new Date(Date.now() - 2 * 864e5) // за вчера данных может ещё не быть
  const date = day.toISOString().slice(0, 10)
  const source = `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/ru.wikipedia/all-access/${date.replaceAll('-', '/')}`
  const data = await getJson(source)
  const topics = data.items[0].articles
    .filter(a => !a.article.includes(':') && a.article !== 'Заглавная_страница')
    .slice(0, 20)
    .map(a => ({ title: a.article.replaceAll('_', ' '), views: a.views }))
  return { date, source, topics }
}

// Тема и похожие на неё статьи: из них делаются вопросы и неверные варианты
export async function getMaterials(title) {
  const items = await fetchMaterials(title, 'free')
  if (items.filter(m => m.image).length >= 5) return items
  // Свободных картинок мало: добираем остальные и помечаем их
  const extra = new Map((await fetchMaterials(title, 'any')).map(m => [m.title, m]))
  return items.map(m => {
    const e = extra.get(m.title)
    return !m.image && e?.image ? { ...m, image: e.image, fileUrl: e.fileUrl, nonFree: true } : m
  })
}

async function fetchMaterials(title, license) {
  const params = new URLSearchParams({
    action: 'query', format: 'json', origin: '*',
    generator: 'search', gsrsearch: `morelike:${title}`, gsrlimit: '19',
    prop: 'extracts|pageimages|description|info', inprop: 'url',
    exintro: '1', explaintext: '1', exsentences: '2', exlimit: 'max',
    piprop: 'thumbnail|name', pithumbsize: '500', pilimit: 'max', pilicense: license,
  })
  const main = new URLSearchParams(params)
  main.delete('generator'); main.delete('gsrsearch'); main.delete('gsrlimit')
  main.set('titles', title); main.set('redirects', '1')
  // Чтобы хватило картинок: три страницы похожих статей и ссылки из самой статьи
  const pages = [0, 19, 38].map(offset => {
    const p = new URLSearchParams(params); p.set('gsroffset', offset); return p
  })
  const links = new URLSearchParams(main)
  links.delete('titles'); links.delete('redirects')
  links.set('generator', 'links'); links.set('titles', title); links.set('redirects', '1')
  links.set('gplnamespace', '0'); links.set('gpllimit', '20')
  const base = 'https://ru.wikipedia.org/w/api.php?'
  const results = await Promise.all([main, ...pages, links].map(p => getJson(base + p)))
  const unique = new Map(results.flatMap(r => Object.values(r.query?.pages ?? {})).map(p => [p.title, p]))
  return [...unique.values()]
    .filter(p => p.extract && p.description)
    .map(p => ({
      title: p.title, text: p.extract, description: p.description, url: p.fullurl,
      image: p.thumbnail?.source,
      fileUrl: p.pageimage && `https://ru.wikipedia.org/wiki/Файл:${encodeURIComponent(p.pageimage)}`,
    }))
}
