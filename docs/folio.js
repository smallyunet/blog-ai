'use strict'

const one = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]

one('#mode').addEventListener('click', () => {
  const root = document.documentElement
  const next = getComputedStyle(root).colorScheme === 'dark' ? 'light' : 'dark'
  root.dataset.theme = next
  try { localStorage.setItem('folio-theme', next) } catch {}
})

const query = one('#query')
if (query) {
  const posts = all('.entry').map(item => [item, item.querySelector('.copy').textContent.toLowerCase()])
  const matches = one('#matches')
  function filterPosts() {
    const text = query.value.trim().toLowerCase()
    const terms = text.split(/\s+/)
    let count = 0
    for (const [item, content] of posts) {
      item.hidden = !terms.every(term => content.includes(term))
      if (!item.hidden) count++
    }
    one('#empty').hidden = count > 0
    matches.hidden = !text
    matches.textContent = '找到 ' + count + ' 篇文章'
    const url = new URL(location.href)
    if (text) url.searchParams.set('q', text)
    else url.searchParams.delete('q')
    history.replaceState(null, '', url)
  }
  query.value = new URLSearchParams(location.search).get('q') || ''
  query.addEventListener('input', filterPosts)
  one('#reset').addEventListener('click', () => {
    query.value = ''
    filterPosts()
    query.focus()
  })
  filterPosts()
}

const progress = one('#progress')
if (progress) {
  const outline = one('#outline')
  const links = all('.toc-link').map(link => ({
    link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1)))
  })).filter(pair => pair.heading)
  if (outline) {
    const small = matchMedia('(max-width:940px)')
    const adapt = () => { outline.open = !small.matches }
    adapt()
    small.addEventListener('change', adapt)
    outline.addEventListener('click', event => {
      if (small.matches && event.target.closest('a')) outline.open = false
    })
  }

  let selected, pending
  function update() {
    pending = false
    const limit = Math.max(1, document.documentElement.scrollHeight - innerHeight)
    const ratio = Math.max(0, Math.min(1, scrollY / limit))
    progress.style.transform = 'scaleX(' + ratio + ')'
    const current = links.filter(({heading}) => heading.getBoundingClientRect().top <= 90 || ratio >= .999).pop()
    if (current === selected) return
    selected?.link.removeAttribute('aria-current')
    selected = current
    if (!current) return
    current.link.setAttribute('aria-current', 'location')
    const rail = outline.parentElement
    if (outline.open && getComputedStyle(rail).position === 'sticky') {
      const top = current.link.getBoundingClientRect().top - rail.getBoundingClientRect().top
      if (top < 0 || top + current.link.offsetHeight > rail.clientHeight) {
        rail.scrollTop += top - rail.clientHeight / 3
      }
    }
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update)
    pending = true
  }
  window.addEventListener('scroll', schedule, {passive:true})
  window.addEventListener('resize', schedule)
  window.addEventListener('load', schedule)
  update()

  const viewer = one('#viewer')
  viewer.addEventListener('click', () => viewer.close())
  for (const img of all('.prose img')) {
    if (img.closest('a') || !viewer.showModal) continue
    img.tabIndex = 0
    img.setAttribute('role', 'button')
    img.setAttribute('aria-label', '放大图片 ' + img.alt)
    img.addEventListener('click', () => {
      const large = viewer.querySelector('img')
      large.src = img.currentSrc || img.src
      large.alt = img.alt
      viewer.showModal()
    })
    img.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        img.click()
      }
    })
  }
  for (const table of all('.prose table')) table.tabIndex = 0
}
