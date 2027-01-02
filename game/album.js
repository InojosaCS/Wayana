// Álbum de barajitas. Getting close to a place for the first time takes its
// picture from the same spot as the guide and sticks it in the album.
// It gives a free drive somewhere to go without a timer or a way to lose.
const album = (() => {
  const saveKey = 'wayana.album.1'
  // Each entry is a stable share link. See city-views.js. Saved albums refer to
  // these, so a place can move between pages but its link cannot change.
  const pages = [
    [
      'Colegios',
      'Schools',
      '#1565c0',
      ['#pzo-61', '#iberoamericano', '#los-proceres', '#gonzalo-mendez', '#pzo-67', '#pzo-62'],
    ],
    [
      'Alta Vista',
      'Alta Vista',
      '#c62828',
      ['#pzo-13', '#pzo-37', '#pzo-41', '#pzo-38', '#pzo-84', '#pzo-14'],
    ],
    [
      'Los de siempre',
      'The classics',
      '#e08a00',
      ['#pzo-43', '#pzo-40', '#pzo-29', '#plaza-villa-latina', '#castillito', '#pzo-26'],
    ],
    [
      'El río y la salida',
      'River and roads out',
      '#00796b',
      ['#pzo-0', '#pzo-2', '#pzo-28', '#pzo-4', '#pzo-76', '#pzo-89'],
    ],
  ]
  const t = (es, en) => (lang === 'es' ? es : en)
  const stickers = pages.flatMap(([, , colour, links], page) =>
    links.map((link) => {
      const point = landmarkLinks.get(link) ?? secondaryViews.get(link)
      const [x, z, tx, tz] = approaches[point[0]]
      return { link, point, page, colour, name: point[0], x, z, tx, tz }
    })
  )
  stickers.forEach((s, i) => (s.number = i + 1))
  // link → thumbnail, or '' when the browser had no room left for the picture.
  let owned = {}
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey))
    for (const { link } of stickers) if (typeof saved?.[link] === 'string') owned[link] = saved[link]
  } catch {}
  const has = (s) => Object.hasOwn(owned, s.link)
  const count = () => stickers.filter(has).length
  function keep() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(owned))
    } catch {
      // Full storage. Losing old pictures is better than losing the album.
      try {
        const bare = Object.fromEntries(Object.keys(owned).map((link) => [link, '']))
        localStorage.setItem(saveKey, JSON.stringify(bare))
      } catch {}
    }
  }

  const REACH = 30
  let wait = 0,
    next = null,
    posing = null
  function step(dt) {
    if ((wait -= dt) > 0) return
    wait = 0.25
    const p = target(),
      seen = posing
    posing = null
    let best = Infinity
    next = null
    for (const s of stickers) {
      if (has(s)) continue
      const d = hyp(s.x - p.x, s.z - p.z)
      if (d < REACH) {
        // The street around someone who just landed here appears with the next
        // frame, so the picture waits for the second look.
        if (seen === s) collect(s)
        else posing = s
        return
      }
      if (d < best) {
        best = d
        next = s
      }
    }
    chip()
  }
  function collect(s) {
    const shot = scene3d.picture(s, landmarkPitch.get(s.name) ?? 0.08, 360, 440)
    owned[s.link] = shot.toDataURL('image/jpeg', 0.8)
    next = null
    keep()
    chip()
    celebrate(s)
    chime(count() === stickers.length ? [523, 659, 784, 1047] : [587, 784, 988])
  }

  const card = (s) =>
    `<figure class="sticker" style="--band:${s.colour}"><div>${
      owned[s.link] ? `<img src="${owned[s.link]}" alt="" />` : icon('camera', 34)
    }</div><figcaption><b>${s.number}</b>${s.name}</figcaption></figure>`
  let hide
  function celebrate(s) {
    const note = $('albumNote')
    note.innerHTML = `${card(s)}<strong>${t('¡La tengo!', 'Got it!')}</strong><small>${count()}/${stickers.length}</small>`
    note.hidden = false
    note.getAnimations().forEach((a) => a.cancel())
    clearTimeout(hide)
    hide = setTimeout(() => (note.hidden = true), 3600)
  }

  // Comparing with innerHTML never matches, since the browser rewrites the
  // markup. Remember what was written and leave an unchanged button alone.
  const written = new Map()
  function write(el, html) {
    if (written.get(el) === html) return
    written.set(el, html)
    el.innerHTML = html
  }
  // Street chip: how many, and which way to the closest missing one.
  function chip() {
    const el = $('albumChip'),
      button = $('albumOpen')
    const tally = `${count()}/${stickers.length}`
    let arrow = ''
    if (next) {
      const p = target()
      const bearing = atan2(next.x - p.x, p.z - next.z) - p.a
      arrow = `<span><i style="rotate:${bearing.toFixed(2)}rad">↑</i>${metric(hyp(next.x - p.x, next.z - p.z))}</span>`
    }
    write(el, icon('album', 24) + `<b>${tally}</b>` + arrow)
    write(button, icon('album', 24) + `<span>${tally}</span>`)
    const label = t('Álbum de barajitas', 'Sticker album') + ' · ' + tally
    button.title = button.ariaLabel = label
    el.title = el.ariaLabel = next ? label + ' · ' + next.name : label
  }

  let zoomed = null
  function open() {
    zoomed = null
    const missing = stickers.length - count()
    modal(
      open,
      t('Puerto Ordaz', 'Puerto Ordaz'),
      `${t('Álbum', 'Album')} ${count()}/${stickers.length}`,
      `<p class="albumHint">${
        missing
          ? t(
              'Acércate a un lugar y la barajita es tuya.',
              'Get close to a place and its sticker is yours.'
            )
          : t('¡Álbum lleno! Puerto Ordaz completo.', 'Album complete! You know all of Puerto Ordaz.')
      }</p>` +
        pages
          .map(
            ([es, en, colour], page) =>
              `<h3 style="--band:${colour}">${t(es, en)}</h3><div class="stickers">${stickers
                .filter((s) => s.page === page)
                .map((s) =>
                  has(s)
                    ? `<button data-sticker="${s.link}">${card(s)}</button>`
                    : `<button class="missing" data-sticker="${s.link}" style="--band:${colour}"><b>${s.number}</b>${s.name}</button>`
                )
                .join('')}</div>`
          )
          .join('') +
        (count()
          ? `<button class="primary wide" data-album="share">${icon('share', 20)}${t('Compartir mi álbum', 'Share my album')}</button>`
          : '')
    )
  }
  function detail(s) {
    zoomed = s
    modal(
      () => detail(s),
      `${s.number}/${stickers.length}`,
      s.name,
      `<div class="albumZoom">${card(s)}</div><div class="albumActions"><button data-album="back">${icon('chevron', 18)}${t('Álbum', 'Album')}</button><button data-album="map">${icon('map', 20)}${t('Mapa', 'Map')}</button><button class="primary" data-album="share">${icon('share', 20)}${t('Compartir', 'Share')}</button></div>`
    )
  }
  function locate(s) {
    popup.close()
    if (mayor.active || globalThis.shortStory) return
    if (!full) showMap(true)
    markPoint(s.point)
  }
  popup.addEventListener('click', (e) => {
    const link = e.target.closest('[data-sticker]')?.dataset.sticker
    if (link) {
      const s = stickers.find((s) => s.link === link)
      return has(s) ? detail(s) : locate(s)
    }
    const action = e.target.closest('[data-album]')?.dataset.album
    if (action === 'back') open()
    if (action === 'map') locate(zoomed)
    if (action === 'share') send(zoomed)
  })

  const load = (src) =>
    new Promise((done) => {
      const image = new Image()
      image.onload = () => done(image)
      image.onerror = () => done(null)
      image.src = src
    })
  function wrap(c, text, width) {
    const lines = ['']
    for (const word of text.split(' ')) {
      const longer = (lines.at(-1) + ' ' + word).trim()
      if (c.measureText(longer).width > width && lines.at(-1)) lines.push(word)
      else lines[lines.length - 1] = longer
    }
    return lines
  }
  function stamp(c, s, image, x, y, w) {
    const h = w * 1.36,
      edge = w * 0.045
    c.fillStyle = has(s) ? '#fff' : '#ffffff1f'
    c.beginPath()
    c.roundRect(x, y, w, h, w * 0.05)
    c.fill()
    c.textAlign = 'center'
    if (!has(s)) {
      c.fillStyle = '#ffffff66'
      c.font = `900 ${w * 0.3}px Nunito, Arial`
      c.fillText(s.number, x + w / 2, y + h * 0.58)
      return
    }
    const ph = (w - 2 * edge) * 1.1
    if (image) {
      // Fill the frame without stretching the picture.
      const k = Math.min(image.width / (w - 2 * edge), image.height / ph)
      const sw = (w - 2 * edge) * k,
        sh = ph * k
      c.drawImage(
        image,
        (image.width - sw) / 2,
        (image.height - sh) / 2,
        sw,
        sh,
        x + edge,
        y + edge,
        w - 2 * edge,
        ph
      )
    }
    c.fillStyle = s.colour
    c.fillRect(x + edge, y + edge + ph, w - 2 * edge, h - ph - 2 * edge)
    c.fillStyle = '#fff'
    let size = w * 0.085
    c.font = `900 ${size}px Nunito, Arial`
    const lines = wrap(c, s.name, w - 4 * edge).slice(0, 2)
    const middle = y + edge + ph + (h - ph - 2 * edge) / 2
    lines.forEach((line, i) =>
      c.fillText(line, x + w / 2, middle + size * 0.36 + (i - (lines.length - 1) / 2) * size * 1.1)
    )
  }
  // A tall picture suits a status or a story. One sticker, or the whole album.
  async function send(s) {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1350
    const c = canvas.getContext('2d')
    c.fillStyle = s?.colour ?? '#12304a'
    c.fillRect(0, 0, 1080, 1350)
    c.fillStyle = '#ffcf33'
    c.fillRect(0, 0, 1080, 14)
    c.textAlign = 'center'
    c.fillStyle = '#fff'
    if (s) {
      c.font = '900 84px Nunito, Arial'
      c.fillText(t('¡LA TENGO!', 'GOT IT!'), 540, 128)
      stamp(c, s, await load(owned[s.link]), 190, 180, 700)
    } else {
      c.font = '900 64px Nunito, Arial'
      c.fillText(t('PUERTO ORDAZ', 'PUERTO ORDAZ') + ` · ${count()}/${stickers.length}`, 540, 100)
      const images = await Promise.all(
        stickers.map((one) => (owned[one.link] ? load(owned[one.link]) : null))
      )
      stickers.forEach((one, i) =>
        stamp(c, one, images[i], 42 + (i % 6) * 168, 150 + Math.floor(i / 6) * 262, 156)
      )
    }
    c.fillStyle = '#fff'
    c.font = '900 40px Nunito, Arial'
    c.textAlign = 'center'
    c.fillText('WAYANA', 540, 1262)
    c.font = '700 27px Nunito, Arial'
    c.fillText(
      t(
        'El juego de Puerto Ordaz · gratis, sin instalar',
        'The Puerto Ordaz game · free, no install'
      ),
      540,
      1302
    )
    share.credit(canvas)
    await share.picture(canvas, {
      name: 'wayana-album',
      hash: s?.link,
      text: s
        ? t(
            `${s.name}: ¡la tengo! ¿Cuántas de Puerto Ordaz tienes tú?`,
            `${s.name}: got it! How many Puerto Ordaz stickers do you have?`
          )
        : t(
            `Llevo ${count()} de ${stickers.length} barajitas de Puerto Ordaz. ¿Tú cuántas?`,
            `I have ${count()} of ${stickers.length} Puerto Ordaz stickers. You?`
          ),
    })
  }
  $('albumChip').onclick = open
  return {
    step,
    render: chip,
    open,
    count,
    get next() {
      return next
    },
  }
})()
// A spinning gold card over the closest missing place.
function stickerMarker(T, scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 128
  const c = canvas.getContext('2d')
  c.fillStyle = '#fff'
  c.fillRect(2, 2, 92, 124)
  c.fillStyle = '#ffc629'
  c.fillRect(9, 9, 78, 110)
  c.fillStyle = '#12304a'
  c.font = '900 84px Arial'
  c.textAlign = 'center'
  c.fillText('?', 48, 94)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1.5, 2),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.5, fog: false })
  )
  mesh.name = 'Missing sticker'
  scene.add(mesh)
  return {
    mesh,
    place(s, ms) {
      mesh.visible = !!s
      if (!s) return
      mesh.position.set(s.x, walkingHeight(s.x, s.z) + 2.1 + 0.16 * sin(ms * 0.0025), s.z)
      mesh.rotation.y = ms * 0.0017
    },
  }
}
