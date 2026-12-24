// A separate, untimed trip. Deep links still open the original city and race.
globalThis.shortStory =
  location.hash && location.hash !== '#turno'
    ? null
    : (() => {
        const t = (es, en) => (lang === 'es' ? es : en)
        const paths = turnoRoute.map((points) => {
          let length = 0
          const nodes = points.map(([x, z], i) => {
            if (i) length += Math.hypot(x - points[i - 1][0], z - points[i - 1][1])
            return { x, z, d: length }
          })
          function at(d) {
            d = clamp(d, 0, length)
            const j = nodes.findIndex((p, i) => i && p.d >= d)
            const a = nodes[j - 1],
              b = nodes[j],
              f = (d - a.d) / (b.d - a.d)
            return [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f]
          }
          return {
            length,
            pose(d, lane) {
              const [x, z] = at(d),
                [u, v] = at(d - 10),
                [r, s] = at(d + 16)
              const a = Math.atan2(r - u, v - s)
              return { x: x + lane * Math.cos(a), z: z + lane * Math.sin(a), a }
            },
          }
        })
        let stage = 0,
          d = 0,
          lane = 0,
          count = 0,
          gate,
          mode,
          boost = 0,
          root,
          ring
        const held = new Set(),
          results = []
        const stops = ['Mercado de Unare', 'Terminal de Pasajeros', 'Hospital Uyapar']
        function jobs() {
          return [
            [
              t('Busca una planta eléctrica', 'Pick up a generator'),
              t('¡Hay dos plantas!', 'Two generators!'),
              t(
                'Una va al hospital. ¿A dónde mandamos la otra?',
                'One goes to the hospital. Where should we send the other?'
              ),
              [
                t('Al mercado', 'The market'),
                t('Los puestos vuelven a abrir.', 'The market stalls reopen.'),
              ],
              [
                t('A la escuela', 'The school'),
                t('La escuela recupera la luz.', 'The school lights come back on.'),
              ],
            ],
            [
              t('Busca al personal de guardia', 'Pick up the night crew'),
              t('¡Arrancan los buses!', 'The buses are running!'),
              t(
                'Un bus lleva al personal al Uyapar. ¿A quién recoge el segundo?',
                'One bus takes the staff to Uyapar. Who gets the second bus?'
              ),
              [
                t('A los pacientes', 'Patients'),
                t('Los pacientes llegan a sus citas.', 'Patients make their appointments.'),
              ],
              [
                t('A las familias', 'Families'),
                t(
                  'Las familias pueden visitar a los pacientes.',
                  'Families can visit their loved ones.'
                ),
              ],
            ],
            [
              t('Lleva la planta al hospital', 'Deliver the generator'),
              t('¡Volvió la luz!', 'Power is back!'),
              t(
                'Emergencias ya tiene luz y personal. ¿Qué abrimos también?',
                'The ER has power and staff. What else should we open?'
              ),
              [
                t('La farmacia', 'The pharmacy'),
                t('La farmacia abre toda la noche.', 'The pharmacy stays open all night.'),
              ],
              [
                t('El laboratorio', 'The lab'),
                t('El laboratorio vuelve a hacer exámenes.', 'The lab starts running tests again.'),
              ],
            ],
          ]
        }
        function button(label, id) {
          return '<button data-turno="' + id + '">' + label + '</button>'
        }
        function travel(to) {
          location.hash = to
          location.reload()
        }
        function panel(title, body, actions) {
          root.className = 'brief'
          root.innerHTML =
            '<div class="tools">' +
            button(lang === 'es' ? 'EN' : 'ES', 'lang') +
            button(t('Ciudad libre', 'Free roam'), 'classic') +
            '</div><article><div class="tricolor"></div><small>PUERTO ORDAZ / ' +
            (mode === 'intro'
              ? '5–8 MIN'
              : mode === 'end'
                ? '3 / 3'
                : stage + 1 + ' / 3　' + stops[stage]) +
            '</small><h1>' +
            title +
            '</h1>' +
            body +
            '<footer>' +
            actions +
            '</footer></article>'
        }
        function show() {
          const job = jobs()[stage]
          if (mode === 'intro')
            return panel(
              'Wayana',
              '<div class="call"><div class="portrait p1"></div><p><b>' +
                t('Mamá · Turno de noche', 'Mamá · Night shift') +
                '</b><br>' +
                t(
                  '«Se fue la luz en el Uyapar y estamos varados en el terminal. ¿Nos ayudas?»',
                  '“Uyapar lost power and we’re stuck at the bus station. Can you help?”'
                ) +
                '</p></div><p>' +
                t(
                  'Eres alcalde. Busca una planta, recoge al personal y abre emergencias.',
                  'You’re the mayor. Get a generator, pick up the crew and reopen the ER.'
                ) +
                '</p>',
              button(t('Ir al mercado →', 'Go to the market →'), 'drive')
            )
          if (mode === 'choice')
            return panel(
              job[1],
              '<p>' + job[2] + '</p>',
              button(job[3][0], '0') + button(job[4][0], '1')
            )
          if (mode === 'report')
            return panel(
              t('¡Listo!', 'Done!'),
              '<p>' +
                jobs()[stage][3 + results[stage]][1] +
                '</p><p>' +
                t('Siguiente parada', 'Next stop') +
                ' · ' +
                stops[stage + 1] +
                '</p>',
              button(t('Continuar →', 'Continue →'), 'next')
            )
          if (mode === 'end')
            return panel(
              '¡Venezuela se arregló!',
              '<p>' +
                t(
                  'Mamá dice «Bueno, por lo menos el Uyapar. ¡Ya estamos de guardia!»',
                  'Mamá says “Well, Uyapar did, anyway. We’re on duty!”'
                ) +
                '</p>' +
                results.map((n, i) => '<div>✓ ' + jobs()[i][3 + n][1] + '</div>').join('') +
                '<p>★ ' +
                count +
                ' / 27　' +
                t('Aros dorados', 'Golden rings') +
                '</p>',
              button(t('Otra vez', 'Replay'), 'again') +
                button(t('Pique en Loefling', 'Loefling race'), 'pique')
            )
          root.className = 'trip'
          root.innerHTML =
            '<aside><small>' +
            (stage + 1) +
            ' / 3　' +
            stops[stage] +
            '</small><br>' +
            job[0] +
            '<progress max="1"></progress><small id="meters"></small></aside><div class="tools">' +
            button('Ⅱ', 'pause') +
            '</div><div id="pedals">' +
            button('◀', 'left') +
            button(t('Acelerar', 'Accelerate'), 'gas') +
            button('▶', 'right') +
            '</div><div id="tip">' +
            t(
              'Mantén W o ↑ para avanzar. El carro gira solo.',
              'Hold W or ↑ to drive. The car turns for you.'
            ) +
            '</div>'
        }
        function gatePose() {
          ring.visible = gate <= 9
          const pos = paths[stage].pose(
            (paths[stage].length * gate) / 10,
            gate % 3 === 0 ? 0 : gate % 3 === 1 ? -1.65 : 1.65
          )
          ring.position.set(pos.x, 1.65, pos.z)
          ring.rotation.y = -pos.a
        }
        function go() {
          mode = 'drive'
          gate = 1
          lane = d = boost = speed = 0
          held.clear()
          gatePose()
          show()
        }
        function pause() {
          mode = 'pause'
          held.clear()
          panel(
            t('En pausa', 'Paused'),
            '<p>' + stops[stage] + '</p>',
            button(t('Seguir', 'Resume'), 'resume') + button(t('Reiniciar', 'Restart'), 'again')
          )
        }
        function action(id) {
          if (id === 'lang') {
            lang = lang === 'es' ? 'en' : 'es'
            document.documentElement.lang = lang
            return mode === 'pause' ? pause() : show()
          }
          if (id === 'classic' || id === 'pique') return travel(id)
          if (id === 'again') {
            stage = count = 0
            results.length = 0
            mode = 'intro'
            Object.assign(car, paths[0].pose(0, 0))
            ring.visible = false
            show()
          }
          if (id === 'pause') pause()
          if (id === 'resume') {
            mode = 'drive'
            show()
          }
          if (id === 'drive') go()
          if (id === 'next') {
            stage++
            go()
          }
          if (id === '0' || id === '1') {
            results.push(+id)
            mode = stage === 2 ? 'end' : 'report'
            show()
          }
        }
        function start() {
          driving = true
          hoodView = false
          viewPitch = viewYaw = 0
          Object.assign(car, paths[0].pose(0, 0))
          document.body.classList.add('short')
          root = document.createElement('div')
          root.id = 'turno'
          document.body.append(root)
          ring = new THREE.Mesh(
            new THREE.TorusGeometry(1.42, 0.13, 8, 48),
            new THREE.MeshBasicMaterial({ color: 0xffbf13 })
          )
          ring.visible = false
          scene3d.scene.add(ring)
          root.onclick = (e) => action(e.target.dataset.turno)
          root.onpointerdown = (e) => {
            const key = e.target.dataset.turno
            if (['left', 'right', 'gas'].includes(key)) {
              e.target.setPointerCapture(e.pointerId)
              held.add(key)
              e.target.onlostpointercapture = () => held.delete(key)
            }
          }
          for (const name of ['keydown', 'keyup'])
            window.addEventListener(
              name,
              (e) => {
                if (e.metaKey || e.ctrlKey || e.altKey) return
                e.stopImmediatePropagation()
                const key = {
                  KeyW: 'gas',
                  ArrowUp: 'gas',
                  KeyA: 'left',
                  ArrowLeft: 'left',
                  KeyD: 'right',
                  ArrowRight: 'right',
                }[e.code]
                if (name === 'keyup') {
                  held.delete(key)
                  return
                }
                if (e.code === 'Escape' && !e.repeat) {
                  if (mode === 'drive') pause()
                  else if (mode === 'pause') action('resume')
                }
                if (key && mode === 'drive') {
                  held.add(key)
                  e.preventDefault()
                }
              },
              true
            )
          window.addEventListener('blur', () => held.clear())
          mode = 'intro'
          show()
        }
        function frame(dt, ms) {
          if (mode === 'drive') {
            const path = paths[stage]
            const steer = Number(held.has('right')) - Number(held.has('left'))
            lane = clamp(lane + steer * dt * 4, -1.9, 1.9)
            boost = Math.max(0, boost - dt)
            const max = boost ? 31 : 26
            speed = clamp(speed + dt * (held.has('gas') ? 13 : -22), 0, max)
            d = Math.min(path.length, d + speed * dt)
            Object.assign(car, path.pose(d, lane))
            if (gate <= 9 && d >= (path.length * gate) / 10) {
              if (Math.abs(lane - (gate % 3 === 0 ? 0 : gate % 3 === 1 ? -1.65 : 1.65)) < 1.26) {
                count++
                boost = 2
              }
              gate++
              gatePose()
            }
            $('meters').textContent = Math.ceil(path.length - d) + ' m　 •　 ★ ' + count + ' / 27'
            root.querySelector('progress').value = d / path.length
            $('tip').textContent = boost
              ? t('★ ¡Turbo!', '★ Boost!')
              : speed < 1
                ? t(
                    'Mantén W o ↑ para avanzar. El carro gira solo.',
                    'Hold W or ↑ to drive. The car turns for you.'
                  )
                : t('A / D para recoger aros · Opcional', 'A / D to collect rings · Optional')
            if (d >= path.length) {
              mode = 'choice'
              held.clear()
              speed = 0
              show()
            }
          }
          scene3d.draw(dt, ms)
        }
        return { start, frame }
      })()
