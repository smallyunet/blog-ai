// Convert single-line numbered Markdown notes before Marked resolves references.
hexo.extend.filter.register('before_post_render', data => {
  if (!data.source?.endsWith('.md')) return data
  const ids = new Set()
  data.content = data.content.replace(/^\[\^(\d+)\]:[ \t]+(.+)$/gm, (_, id, text) => {
    ids.add(id)
    return '<span id="note-' + id + '"></span>[' + id + ' ↩](#ref-' + id + ') ' + text + '\n'
  })
  const seen = new Set()
  data.content = data.content.replace(/\[\^(\d+)\]/g, (raw, id) => {
    if (!ids.has(id)) return raw
    const attr = seen.has(id) ? '' : ' id="ref-' + id + '"'
    seen.add(id)
    return '<sup' + attr + '><a href="#note-' + id + '">[' + id + ']</a></sup>'
  })
  return data
})
