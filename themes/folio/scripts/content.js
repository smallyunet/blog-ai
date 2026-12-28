const { existsSync } = require('node:fs')
const { resolve } = require('node:path')
const { stripHTML } = require('hexo-util')

// Some imported reports linked to files that weren't included in the migration.
const imported = /^(?:single-wallet-onchain-interaction-reading-guide\.md|results\/[\w.]+|[\w]+\.py|README\.md|\.\.\/pons_v2_graduation\/REPORT\.md)$/
const compact = text => stripHTML(text).replace(/[\s（）]/g, '')

hexo.extend.helper.register('folioContent', page => {
  const origin = hexo.config.url + '/'
  const html = page.content.replaceAll('href="' + origin, 'href="/').replaceAll('src="' + origin, 'src="/')
  // Keep fragment identifiers even when the source repeats the article title.
  return html.replace(/^<h1 id="([^"]+)">(.+?)<\/h1>/, (heading, id, text) =>
    compact(text) === compact(page.title) ? '<span id="' + id + '"></span>' : heading
  ).replace(/<(\/?)h1(?=[ >])/g, '<$1h2')
    .replace(/<a href="([^"]+)"[^>]*>(.*?)<\/a>/g, (link, url, label) => {
      if (!imported.test(url) || existsSync(resolve(page.asset_dir, url))) return link
      return '<span class="missing">' + label + '<small>（未收录附件）</small></span>'
    })
})
