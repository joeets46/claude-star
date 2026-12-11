// Claude Ulduz: mesajı ulduzla, soldakı ulduza basıb ora qayıt.

// claude.ai-də mesajları tapmaq üçün. Sayt dəyişsə, yalnız bu sətri düzəlt.
const MESSAGE = '[data-testid="user-message"], .font-claude-response'

let stars = [] // bu söhbətin ulduzları: [{ id, title }]
let chat = '' // hansı söhbət açıqdır
let hovered = null // siçan hansı mesajın üstündədir

// ---------- Yaddaş (hər söhbət ayrıca saxlanır) ----------

const storage = globalThis.chrome?.storage?.local

async function load(key) {
  if (storage) return (await storage.get(key))[key] ?? []
  return JSON.parse(localStorage.getItem(key) ?? '[]')
}

function save() {
  const key = 'ulduz:' + chat
  if (storage) storage.set({ [key]: stars })
  else localStorage.setItem(key, JSON.stringify(stars))
}

// ---------- Mesajlar ----------

function messages() {
  return [...document.querySelectorAll(MESSAGE)].filter(
    el => !el.parentElement.closest(MESSAGE),
  )
}

function textOf(el) {
  return el.textContent.replace(/\s+/g, ' ').trim()
}

// Mesajın daimi adı: mətnindən hesablanan rəqəm. Səhifə yenilənəndə dəyişmir.
function idOf(el) {
  let hash = 0
  for (const char of textOf(el)) hash = (hash * 31 + char.codePointAt(0)) | 0
  return String(hash)
}

// ---------- Mesajın yanındakı ☆ düyməsi ----------

const starButton = document.createElement('button')
starButton.id = 'ulduz-add'
starButton.hidden = true

const rail = document.createElement('div')
rail.id = 'ulduz-rail'

function showStarButton(el) {
  hovered = el
  const box = el.getBoundingClientRect()
  const isStarred = stars.some(s => s.id === idOf(el))
  starButton.textContent = isStarred ? '★' : '☆'
  starButton.title = isStarred ? 'Ulduzu sil' : 'Ulduzla'
  starButton.style.top = Math.max(box.top, 60) + 'px'
  starButton.style.left = Math.max(box.left - 34, 4) + 'px'
  starButton.hidden = false
}

function toggle(el) {
  const id = idOf(el)
  if (stars.some(s => s.id === id)) {
    stars = stars.filter(s => s.id !== id)
  } else {
    // Mətn seçilibsə, başlıq o olur.
    const selected = String(getSelection()).trim()
    const title = (selected || textOf(el)).slice(0, 60)
    stars.push({ id, title })
    sortByPage()
  }
  save()
  drawRail()
}

// Ulduzlar söhbətdəki sıra ilə düzülsün.
function sortByPage() {
  const order = messages().map(idOf)
  stars.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
}

starButton.addEventListener('mousedown', e => e.preventDefault())
starButton.addEventListener('click', () => {
  if (!hovered?.isConnected) return
  toggle(hovered)
  showStarButton(hovered)
})

document.addEventListener('mouseover', e => {
  const el = messages().find(m => m.contains(e.target))
  if (el) showStarButton(el)
})
document.addEventListener('scroll', () => (starButton.hidden = true), true)

// ---------- Soldakı ulduzlar ----------

function jump(id) {
  const el = messages().find(m => idOf(m) === id)
  if (!el) {
    alert('Bu mesaj hazırda səhifədə yoxdur. Bir az yuxarı sürüşdür.')
    return
  }
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  el.classList.add('ulduz-flash')
  setTimeout(() => el.classList.remove('ulduz-flash'), 1500)
}

function drawRail() {
  rail.replaceChildren(
    ...stars.map(star => {
      const item = document.createElement('div')
      item.className = 'ulduz-item'

      const go = document.createElement('button')
      go.className = 'ulduz-go'
      go.textContent = '★'
      go.setAttribute('aria-label', star.title)
      go.addEventListener('click', () => jump(star.id))

      const card = document.createElement('div')
      card.className = 'ulduz-card'

      const title = document.createElement('span')
      title.textContent = star.title
      title.addEventListener('click', () => jump(star.id))

      const remove = document.createElement('button')
      remove.className = 'ulduz-remove'
      remove.textContent = '✕'
      remove.title = 'Ulduzu sil'
      remove.addEventListener('click', () => {
        stars = stars.filter(s => s.id !== star.id)
        save()
        drawRail()
      })

      card.append(title, remove)
      item.append(go, card)
      return item
    }),
  )
}

// Ulduzları söhbət sahəsinin sol kənarına qoy (sol panel ilə mesajlar arasına).
function placeRail() {
  const first = messages()[0]
  rail.hidden = !first
  if (!first) return

  let area = first.parentElement
  while (area && !/(auto|scroll)/.test(getComputedStyle(area).overflowY)) {
    area = area.parentElement
  }
  const left = area ? area.getBoundingClientRect().left : 0
  rail.style.left = left + 8 + 'px'
}

// ---------- Başlanğıc ----------

// claude.ai söhbət dəyişəndə səhifəni yeniləmir, ona görə özümüz yoxlayırıq.
async function refresh() {
  if (!rail.isConnected) document.body.append(rail, starButton)

  if (location.pathname !== chat) {
    chat = location.pathname
    starButton.hidden = true
    stars = await load('ulduz:' + chat)
    drawRail()
  }
  placeRail()
}

refresh()
setInterval(refresh, 700)
