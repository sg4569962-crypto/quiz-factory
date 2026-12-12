const shuffle = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1])

// Прячем слова из названия, чтобы ответ не читался прямо в вопросе
function mask(text, title) {
  return title.split(/[^\p{L}\d]+/u).filter(w => w.length > 3)
    .reduce((t, w) => t.replace(new RegExp(w.slice(0, -2) + '\\p{L}*', 'giu'), '…'), text)
}

// Правильный ответ + 3 неверных из других статей
function choices(item, pool, field) {
  const wrong = shuffle([...new Set(pool.map(p => p[field]))].filter(v => v !== item[field])).slice(0, 3)
  return shuffle([item[field], ...wrong])
}

const TYPES = [
  { id: 'image', how: 'Берётся свободная картинка статьи, правильный ответ — её название, неверные — названия других статей.', name: 'Угадай по картинке', needImage: true, answer: 'title',
    prompt: () => 'Что на картинке?' },
  { id: 'description', how: 'Правильный ответ — краткое описание статьи, неверные — описания других статей.', name: 'Что это такое', answer: 'description',
    prompt: i => `Что такое «${i.title}»?` },
  { id: 'title', how: 'Показывается описание статьи (слова из названия скрыты), нужно выбрать название.', name: 'Найди название', answer: 'title',
    prompt: i => `Что подходит под описание «${mask(i.description, i.title)}»?` },
  { id: 'extract', how: 'Показывается начало статьи (слова из названия скрыты), нужно выбрать название.', name: 'По отрывку', answer: 'title',
    prompt: i => `О чём этот отрывок? «${mask(i.text, i.title)}»` },
  { id: 'truth', how: 'К названию подставляется своё описание (верно) или описание другой статьи (неверно).', name: 'Верю — не верю' },
]

export function generateQuizzes(materials) {
  if (materials.length < 4) throw new Error('нашлось меньше четырёх подходящих статей, выберите другую тему')
  return TYPES.map(type => {
    const items = shuffle(materials.filter(m => !type.needImage || m.image)).slice(0, 5)
    const questions = items.map((item, n) => {
      const source = { title: item.title, url: item.url, fileUrl: type.needImage ? item.fileUrl : null, text: item.text }
      const link = m => ({ title: m.title, url: m.url })
      const base = { id: `${type.id}-${n}`, source }
      if (type.id === 'truth') {
        const others = materials.filter(m => m.description !== item.description)
        const isTrue = n % 2 === 0 || others.length === 0
        const other = isTrue ? item : shuffle(others)[0]
        const shown = other.description
        return { ...base, related: isTrue ? [] : [link(other)], prompt: `«${item.title}» — это ${shown}. Верно?`, options: ['Верно', 'Неверно'], correct: isTrue ? 0 : 1 }
      }
      const options = choices(item, materials, type.answer)
      const related = options.filter(o => o !== item[type.answer]).map(o => link(materials.find(m => m[type.answer] === o)))
      return { ...base, related, nonFree: type.needImage && item.nonFree, prompt: type.prompt(item), image: type.needImage ? item.image : null, options, correct: options.indexOf(item[type.answer]) }
    })
    return { id: type.id, name: type.name, how: type.how, status: 'черновик', questions: shuffle(questions) }
  })
}
