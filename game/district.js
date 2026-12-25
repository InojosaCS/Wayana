// Decode local decimetre offsets before streets.js builds the collision grid.
// Profiles and ring offsets come from tools/district.py. Keep the exact same
// block objects for picking, movement, street tiles and aerial tiles.
for (const [x, z, ...offsets] of districtInfill) {
  const p = [x / 10, z / 10, ...offsets.map((v, k) => (v + (k % 2 ? z : x)) / 10), x / 10, z / 10]
  city.blocks.push([0, 0, p])
}
const districtModels = new Map()
for (const [i, profile, edge, kind, podium, name, ...parts] of districtSites) {
  const block = city.blocks[i]
  const top = parts.length
    ? Math.max(...parts.map((part) => districtStyles[part[0]][1]))
    : districtStyles[profile][1]
  if (name !== 'Hotel Plaza Merú') block[0] = top / 10
  districtModels.set(block, { index: i, profile, edge, kind, podium: podium / 10, name, parts })
}

function districtPoint(block, model) {
  const p = block[2],
    i = model.edge * 2
  return [
    model.name || tr('Building'),
    (p[i] + p[i + 2]) * 0.5,
    (p[i + 1] + p[i + 3]) * 0.5,
    'building',
    model.index,
  ]
}

// Negative u coordinates encode surface type within the existing solid pass.
// The other city meshes only use non-negative UVs. Fade subpixel detail at
// distance so the same material works from a car or a high aerial orbit.
function districtFinish(shader) {
  shader.vertexShader =
    'varying vec2 facadeUV;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfacadeUV=uv;')
  shader.fragmentShader =
    'varying vec2 facadeUV;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 // A frame may cover only part of a pixel. Keep its coverage through
 // lighting so the glass reflection doesn't paint over the metal.
 float frameCoverage=0.;
 vec2 avScale=max(fwidth(facadeUV),vec2(.0001));
 if(facadeUV.x< -1.0){
   vec2 st=vec2(-facadeUV.x,facadeUV.y);
   float surface=floor(st.x/256.);
   if(surface==8.) surface=3.; // Matte glazing retains the same panel joints.
   vec2 p=fract(st);
   vec2 q=abs(p-.5);
   float detail=1.-smoothstep(.04,.42,max(avScale.x,avScale.y));
   vec3 paint=diffuseColor.rgb;
   if(surface==16.||surface==17.){
     // Barred casements. The paired arched lights are common on the
     // older two-storey homes around Curagua. All dimensions are local.
     bool arch=surface==17.;
     float x=arch?abs(fract(p.x*2.)-.5):q.x;
     float radius=arch?.299:.265;
     float top=arch?.646+.177*sqrt(max(0.,1.-x*x/(radius*radius))):.784;
     float edge=max(x-radius,max(.276-p.y,p.y-top));
     float phase=fract(dot(floor(st),vec2(.381,.751)));
     float inset=1.-smoothstep(-.014,.005+avScale.x,edge);
     float bars=abs(fract(x*(arch?13.:21.))-.5);
     float iron=1.-smoothstep(.042,.084+avScale.x*4.,bars);
     iron=mix(iron,.13,smoothstep(.008,.046,avScale.x));
     vec3 glass=mix(vec3(.025,.05,.062),vec3(.147,.205,.24),phase);
     if(phase>.56&&p.y<phase*.6+.19)glass=mix(glass,vec3(.43,.35,.24),.54);
     glass*=.51+.49*smoothstep(.0,.14,top-p.y);
     vec3 grille=arch?vec3(.66,.65,.6):vec3(.29,.277,.24);
     glass=mix(glass,grille,max(iron,1.-smoothstep(.006,.015+avScale.y,q.y)));
     float trim=1.-smoothstep(.013,.025+avScale.x,abs(edge));
     paint*=.84+.16*smoothstep(.01,.14,p.y)-.14*smoothstep(.88,1.,p.y);
     paint=mix(paint,glass,inset*detail);
     paint=mix(paint,vec3(.74,.713,.64),trim*detail);
     if(x<radius+.046&&abs(p.y-.25)<.017)paint*=1.-.48*detail;
   }else if(surface==18.||surface==20.){
     // Paired steel leaves with slats or an open grille at the top.
     float rib=fract(st.y*17.);
     float lip=1.-smoothstep(.055,.12+avScale.y*6.,rib);
     paint*=.79+.19*rib-.37*lip*detail;
     if(surface==20.&&p.y>.68){
       float post=abs(fract(st.x*12.)-.5);
       float bars=1.-smoothstep(.061,.084+avScale.x*3.,post);
       paint=mix(vec3(.029,.038,.043),paint,mix(bars,.15,smoothstep(.02,.07,avScale.x)));
     }
     if(q.x>.474||q.y>.477||abs(p.y-.68)<.012)paint*=.52;
     paint*=.67+.33*smoothstep(.0,.31,p.y);
   }else if(surface==19.){
     // Hollow clay ventilation blocks over privacy walls.
     float cut=1.-smoothstep(.275,.361+avScale.y,max(q.x,q.y));
     paint*=1.-.84*mix(.34,cut,detail);
   }else if(surface==15.){
     // Recessed, barred openings on the low-rise street fronts. Integrate
     // the steelwork at pixel scale so the pattern fades in a moving car.
     float span=max(.001,avScale.x*15.);
     float gap=abs(fract(p.x*15.)-.5);
     float bars=clamp((.073-gap)/span+.5,0.,1.)-
                clamp((-.073-gap)/span+.5,0.,1.);
     bars=mix(bars,.146,smoothstep(.5,1.,span));
     float rail=1.-smoothstep(.021,.027+avScale.y,abs(q.y-.29));
     float reveal=smoothstep(.27,.45,q.y);
     vec3 room=vec3(.038,.063,.071)*(1.-.56*reveal);
     if(fract(floor(st.x)*.617)>.51 && p.y<.71)room=vec3(.18,.155,.126);
     paint=mix(room,paint,max(bars,rail*detail));
     if(q.x>.46 || q.y>.46)paint*=.64;
   }else if(surface==14.){
     // Apartment stack. Keep the concrete apron continuous, with distinct
     // solar screens, blinds and condensers for each dwelling. The same
     // stack collapses to its coverage-weighted colour in the aerial view.
     vec2 unit=floor(st);
     float occ=fract(dot(unit,vec2(.41367,.72411))+.0713*unit.x*unit.y);
     float ac=fract(occ*7.37);
     float depth=smoothstep(.31,.36,p.y)*(1.-smoothstep(.89,.95,p.y));
     vec3 pane=mix(vec3(.038,.054,.061),vec3(.25,.30,.33),occ);
     pane*=1.-.42*smoothstep(.77,.95,p.y);
     if(occ>.61)pane=mix(pane,vec3(.49,.42,.32),step(ac*.46+.34,p.y)*.67);
     if(occ<.43 && p.x<.49)pane*=.45;
     float bars=1.-smoothstep(.012,.035+avScale.x,min(q.x,.5-q.x));
     float edge=1.-smoothstep(.008,.018+avScale.y,abs(q.y-.275));
     pane=mix(pane,vec3(.39,.38,.32),bars*detail);
     paint*=.78+.22*smoothstep(.02,.29,p.y);
     paint=mix(paint*mix(.53,1.,detail),pane,depth*detail);
     paint=mix(paint,vec3(.57,.56,.5),edge*detail);
     if(ac>.49){
       vec2 box=p-vec2(occ>.44?.73:.27,.295);
       if(abs(box.x)<.171&&abs(box.y)<.082){
         float vent=1.-smoothstep(.052,.063,length((box-vec2(.048,0.))*vec2(.56,1.)));
         paint=mix(paint,vec3(.56,.545,.5)*(1.-vent*.75),detail);
       }
     }
   }else if(surface==11.){
     #ifdef STREET_FINISH
     vec3 room=texture2D(homes,st*vec2(.125,.25)).rgb;
     vec3 glass=mix(paint,room,.81);
     paint=glass*(.73+.27*smoothstep(.13,.31,p.y));
     #endif
   }else if(surface==12.){
     #ifdef STREET_FINISH
     // Runoff collects at the edge of the slab above each level.
     vec2 uv=vec2(st.x-3072.,st.y);
     float trail=texture2D(patina,uv*vec2(.63,.082)).r;
     float joint=1.-smoothstep(.0,.025+avScale.y,min(p.y,1.-p.y));
     float wet=smoothstep(.6,.99,p.y+trail*.24);
     float soffit=smoothstep(.79,.99,p.y);
     paint*=1.-detail*(.145*joint+.21*soffit+.29*wet*trail);
     paint*=.94+.12*trail;
     #endif
   }else if(surface==10.){
     // Brushed aluminium. The uplight is applied after diffuse lighting.
     paint*=.76+.21*sin(p.x*3.14159)-.095*detail*step(.97,fract(st.y*9.));
   }else if(surface==9.){
     #ifdef STREET_FINISH
     // Runoff from a roof or sill. A full panel is one unit high, and
     // the horizontal repeat is set in metres by the frontage builder.
     vec2 wall=vec2(st.x-2304.,st.y);
     float stain=texture2D(patina,wall*vec2(.103,.39)).r;
     float wash=texture2D(patina,wall*vec2(.037,.19)).r;
     float drip=smoothstep(.47,.63,stain*.65+wash*.35);
     float wet=smoothstep(.64,.985,wall.y+drip*.26);
     float joint=1.-smoothstep(.0,.018+avScale.x, min(p.x,1.-p.x));
     paint*=1.-.17*joint*detail;
     paint=mix(paint,paint*vec3(.14,.16,.12),wet*(.063+.087*drip));
     #endif
   }else if(surface==7.){
     // Individually framed clear blue curtain wall units.
     paint*=.78+.11*fract(st.x*.57)+.09*p.y;
     paint*=mix(vec3(1.),vec3(.76,.88,1.),.45+.45*p.x);
   }else if(surface>=5. && surface!=13.){
     // Ribbed tile and folded sheet roofs, with deeper seams between units.
     float fold=smoothstep(.85,.99,p.x);
     float join=step(.94,p.y);
     paint*=1.-detail*(.24*fold+.18*join);
     if(surface>5.5)paint*=mix(.74,1.1,fract(floor(st.y)*.731));
   }else{
     vec2 cell=floor(st);
     float rand=fract(dot(cell,vec2(.3751,.6237))+.0713*cell.x*cell.y);
     bool glass=surface==3.;
     bool metal=surface==4.;
     // Slot 2 includes procedural openings. Slot 13 leaves the brick
     // continuous when the building geometry already has windows.
     bool brick=surface==2. || surface==13.;
     float shade=smoothstep(.02,.19,p.y)*(1.-smoothstep(.79,.99,p.y));
     if(brick){
       float layer=floor(st.y*29.);
       float seam=max(step(.93,fract(st.x*11.+.5*mod(layer,2.))),step(.91,fract(29.*p.y)));
       paint=mix(paint,vec3(.63,.41,.29),seam*.24*detail);
     }
     if(metal)paint*=1.-.17*detail*step(.81,fract(p.x*24.));
     if(glass || (!metal && surface!=13. && q.x<.318 && q.y<.267)){
       vec3 pane=(glass?paint:vec3(.072,.136,.167))*(.55+.51*rand+.24*p.y);
       // Curtains, blinds and half-open panes. Fade the narrow slats out
       // once the pixel footprint becomes too large to resolve them.
       float resolved=1.-smoothstep(.012,.05,avScale.y);
       float off=fract(rand*17.);
       if(rand>.79 && p.y>.25+.68*off){
         float slat=step(.66,fract(23.*p.y))*resolved;
         pane=mix(pane,vec3(.38,.33,.29),(.43-.18*slat)*detail);
       }
       if(!glass && rand>.83)pane=mix(pane,paint,.41);
       if(!glass && off>.75 && p.x>.5)pane*=.49;
       if(!glass && off<.24 && p.x<.46)pane=mix(pane,vec3(.41,.41,.39),.36);
       if(!glass && max(q.x*1.08,q.y*1.28)>.301)pane*=.49;
       // Integrate three thin bars across the pixel footprint. A single
       // threshold loses subpixel bars on every other scanline in perspective.
       vec3 gap=vec3(.5-q,q.x);
       vec3 halfWidth=glass?vec3(.011,.014,.007):vec3(.014,.016,.011);
       if(!glass)gap.xy=abs(vec2(.316,.251)-q);
       vec3 span=avScale.xyx;
       vec3 cover=clamp((halfWidth-gap)/span+.5,0.,1.)-
                  clamp((-halfWidth-gap)/span+.5,0.,1.);
       frameCoverage=max(cover.x,max(cover.y,cover.z))*detail;
       vec3 trim=glass?mix(paint,vec3(.29,.31,.32),.39):vec3(.27,.25,.22);
       float reveal=glass?smoothstep(.71,1.,p.y):smoothstep(.61,.76,p.y);
       pane*=1.-.45*reveal;
       paint=mix(glass?paint:paint*.66,pane,detail);
       paint=mix(paint,trim,frameCoverage);
     }else if(!metal && surface!=13.){
       paint*=.76+.24*shade;
       if(p.y<.03)paint*=1.15;
       if(q.x<.33 && abs(p.y-.216)<.02)paint*=.49;
     }
   }
   diffuseColor.rgb=paint;
 }
 `
    )
}

// Cut each roof triangle along the actual bearing of the ridge. Clipping
// triangles separately also handles the concave footprints of the malls.
function planeCut(polygon, dist) {
  const output = []
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i],
      b = polygon[(i + 1) % polygon.length]
    const d = dist(a),
      e = dist(b)
    if (d >= 0) output.push(a)
    if (d * e < 0) output.push(a.clone().lerp(b, d / (d - e)))
  }
  return output
}
function roofPlanes(ring, faces, shape, direction) {
  let axis = new THREE.Vector2(1, 0),
    longest = 0
  for (let i = 0; i < ring.length; i++) {
    const d = ring[(i + 1) % ring.length].clone().sub(ring[i])
    if (d.lengthSq() > longest) {
      longest = d.lengthSq()
      axis.set(-d.y, d.x).normalize()
    }
  }
  if (direction >= 0) {
    const angle = (direction * Math.PI) / 180
    axis.set(sin(angle), -cos(angle))
  }
  const along = new THREE.Vector2(-axis.y, axis.x)
  function extent(v) {
    const a = ring.map((p) => p.dot(v)),
      low = Math.min(...a),
      high = Math.max(...a)
    return (p) => (p.dot(v) - low) / Math.max(0.01, high - low)
  }
  const u = extent(axis),
    v = extent(along)
  // The roof is the lower envelope of these planes. Extra planes round off
  // barrel roofs. A shallow four-plane cap stands in for the smallest domes.
  let slopes = [() => 0]
  if (shape === 2) slopes = [(p) => 1 - u(p)]
  else if (shape) {
    slopes = [(p) => 2 * u(p), (p) => 2 * (1 - u(p))]
    if (shape === 3 || shape === 5)
      slopes.push(
        (p) => 2 * v(p),
        (p) => 2 * (1 - v(p))
      )
    if (shape >= 4)
      slopes.push(
        () => 1,
        (p) => 0.38 + u(p),
        (p) => 1.38 - u(p)
      )
  }
  const roof = [],
    gables = []
  for (const f of slopes) {
    const cuts = slopes.filter((o) => o !== f).map((o) => (p) => o(p) - f(p))
    for (const face of faces) {
      let poly = face.map((i) => ring[i])
      for (const cut of cuts) poly = planeCut(poly, cut)
      for (let j = 2; j < poly.length; j++)
        roof.push([poly[0], poly[j - 1], poly[j]].map((p) => [p, f(p)]))
    }
    if (!shape) continue
    for (let i = 0; i < ring.length; i++) {
      let a = ring[i],
        b = ring[(i + 1) % ring.length],
        valid = true
      for (const cut of cuts) {
        const d = cut(a),
          e = cut(b)
        if (d < 0 && e < 0) {
          valid = false
          break
        }
        if (d * e < 0) {
          const c = a.clone().lerp(b, d / (d - e))
          if (d < 0) a = c
          else b = c
        } else if (d < 0 || e < 0) {
          valid = false
          break
        }
      }
      if (valid && Math.max(f(a), f(b)) > 0.001) gables.push([a, b, f(a), f(b)])
    }
  }
  return { axis, along, roof, gables }
}

function districtMesh(block, model) {
  const shapes = model.parts.length ? model.parts : [[model.profile]]
  const p = block[2]
  return shapes.map(([id, ...offsets]) => {
    const [bottom, top, levels, material, wall, roof, shape, rise, bearing] = districtStyles[id]
    const ring = []
    if (offsets.length) {
      for (let k = 0; k < offsets.length; k += 2)
        ring.push(new THREE.Vector2(offsets[k] / 10, offsets[k + 1] / 10))
    } else
      for (let k = 0; k < p.length - 2; k += 2)
        ring.push(new THREE.Vector2(p[k] - p[0], p[k + 1] - p[1]))
    const faces = THREE.ShapeUtils.triangulateShape(ring.slice(), [])
    // Keep the mapped outlines for CVG's low terraces and give them flat coping.
    const plaza = block === city.blocks[50] || block === city.blocks[49] || block === city.blocks[48]
    const planes = roofPlanes(ring, faces, plaza ? 0 : shape, bearing)
    return {
      ring,
      planes,
      bottom: bottom / 10,
      // The imported 6.4 m covers both floors. Add the pitch above the gallery.
      top: plaza ? 0.54 : (top + (model.index === 25652 ? rise : 0)) / 10,
      levels,
      material,
      wall: districtPalette[wall],
      roof: plaza ? 0xcdada0 : districtPalette[roof],
      rise: plaza ? 0 : rise / 10,
    }
  })
}

function drawDistrict(block, model, ox, oz, { solid, walls }, street) {
  const x = block[2][0] - ox,
    z = block[2][1] - oz
  const scale = street ? (h) => h : aerialHeight
  model.mesh ??= districtMesh(block, model)
  for (const part of model.mesh) {
    const { ring, planes, material, wall, roof, rise } = part
    const low = scale(part.bottom),
      high = scale(part.top),
      eaves = high - rise
    const at = (a, y) => [x + a.x, y, z + a.y]
    const row = model.kind === 5
    const levels = part.levels || Math.max(1, Math.round((part.top - part.bottom - rise) / 3.25))
    const surface = row ? 6 : 5
    // Fit the entire run in one material slot. The long mall wings can
    // extend several hundred metres from the parent polygon's first vertex.
    if (!part.roofUV) {
      let lo = Infinity,
        hi = -Infinity
      for (const p of ring) {
        const a = p.dot(planes.axis)
        lo = Math.min(lo, a)
        hi = Math.max(hi, a)
      }
      part.roofUV = { start: lo, spacing: Math.max(row ? 1.1 : 1.65, (hi - lo) / 254) }
    }
    const uv = (p) => [
      -(surface * 256 + 1 + (p.dot(planes.axis) - part.roofUV.start) / part.roofUV.spacing),
      p.dot(planes.along) / (row ? 10.5 : 1.15),
    ]
    const emitRoof = solid.roofTriangle ?? solid.tri
    for (const tri of planes.roof) {
      emitRoof(...tri.map(([p, t]) => at(p, eaves + t * rise)), roof, ...tri.map(([p]) => uv(p)))
    }
    for (const [a, b, m, n] of planes.gables)
      solid.quad(at(a, eaves), at(b, eaves), at(b, eaves + n * rise), at(a, eaves + m * rise), wall)
    const winding = THREE.ShapeUtils.isClockWise(ring) ? 1 : -1
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length],
        len = a.distanceTo(b)
      if (len < 0.01) continue
      const corners = [at(a, low), at(b, low), at(b, eaves), at(a, eaves)]
      const site = facadeSites.get(block)
      const campus = campusWalls.get(block)
      const tower = model.index === 25759 || model.index === 25777
      if (site || campus || tower) {
        const dx = (b.x - a.x) / len,
          dz = (b.y - a.y) / len
        const face = (d, h, f = 0) => [
          x + a.x + d * dx - dz * f * winding,
          h,
          z + a.y + d * dz + dx * f * winding,
        ]
        if (tower) {
          residentialTower(model.index, solid, face, len, low, eaves, levels, street)
          continue
        }
        if (model.index === 25652 && i === 8) {
          // South wall runs east to west. Leave the ground-floor passage open.
          const mid = 32.7
          for (const [l, r] of [
            [0, mid - 2.8],
            [mid + 2.8, len],
          ])
            teachingFace(campus, solid, (u, y, d) => face(l + u, y, d), r - l, low, eaves, street)
          solid.quad(
            face(mid - 2.8, 3.14),
            face(mid + 2.8, 3.14),
            face(mid + 2.8, eaves),
            face(mid - 2.8, eaves),
            campus.wall
          )
          continue
        }
        if (campus) {
          teachingFace(campus, solid, face, len, low, eaves, street)
          continue
        }
        drawElevation(
          site,
          solid,
          face,
          len,
          low,
          eaves,
          levels,
          street,
          ring[(i + 2) % ring.length].distanceTo(b)
        )
        continue
      }
      if (len < 1.9 || eaves - low < 2.1) solid.quad(...corners, wall)
      else if (material === 0 && model.kind === 1) {
        uvQuad(
          walls,
          ...corners,
          wall,
          0.01,
          0.005,
          Math.max(0.235, Math.round(len / 3.5) * 0.25 - 0.015),
          levels / 3 - 0.01
        )
      } else {
        const count = Math.max(1, Math.round(len / (material === 2 ? 1.7 : 3.55)))
        uvQuad(
          solid,
          ...corners,
          wall,
          -256 * (1 + material) - 0.01,
          0.001,
          -count + 0.02,
          levels - 0.002
        )
      }
      if (!street || len < 4.5 || eaves - low < 3) continue
      const dx = ((a.y - b.y) / len) * winding,
        dz = ((b.x - a.x) / len) * winding
      const out = (p, y, d) => [x + p.x + dx * d, y, z + p.y + dz * d]
      const balcony = model.kind === 2
      if (balcony || model.kind === 3) {
        const lip = balcony ? 0.75 : 0.29
        for (let floor = 1; floor < levels; floor++) {
          const h = low + ((eaves - low) * floor) / levels
          solid.quad(at(a, h), at(b, h), out(b, h, lip), out(a, h, lip), 0xac9987)
          solid.quad(
            out(a, h - 0.16, lip),
            out(b, h - 0.16, lip),
            out(b, h + 0.11, lip),
            out(a, h + 0.11, lip),
            0xf3e3ca
          )
          if (balcony)
            solid.quad(
              out(a, h + 0.6, lip),
              out(b, h + 0.6, lip),
              out(b, h + 0.68, lip),
              out(a, h + 0.68, lip),
              0x484440
            )
        }
      }
    }
  }
}

// Street-facing gates, lintels and small shade canopies stay out of the
// aerial pass. The importer selects a road-facing edge per footprint.
function districtDoor({ model, at, panel, len, h, side, solid, signs, storefront }) {
  const mid = len * 0.5,
    half = Math.min(len * 0.36, model.kind === 1 ? 1.62 : 2.12)
  const l = mid - half,
    r = mid + half
  if (!storefront) {
    let y = Math.min(2.42, h * 0.73)
    const tone = model.kind === 1 ? 0x49413e : 0x1e3945
    panel(l, r, 0, y, 0.13, tone)
    panel(l - 0.16, l, 0, y, 0.17, 0xe9dbc2)
    panel(r, r + 0.16, 0, y, 0.17, 0xe9dbc2)
    panel(l - 0.16, r + 0.16, y, y + 0.16, 0.91, 0xffecc4)
    solid.quad(
      at(l - 0.16, y),
      at(r + 0.16, y),
      at(r + 0.16, y, 0.91),
      at(l - 0.16, y, 0.91),
      0xbba785
    )
    for (let k = l + 0.17; k < r - 0.04; k += model.kind === 1 ? 0.21 : 0.92)
      panel(k, k + 0.042, 0.05, y, 0.17, 0x928e7f)
    panel(l, r, 0.83, 0.87, 0.17, 0xad9a7a)
  }
  if (model.sign == null) return
  const y = storefront ? Math.min(h - 0.5, 5.65) : Math.min(h - 0.48, 3.16)
  const w = Math.min(len * 0.43, 4.8) * side,
    depth = storefront ? 1.42 : 0.36
  signFace(
    signs,
    model.sign,
    at(mid - w, y - 0.48, depth),
    at(mid + w, y - 0.48, depth),
    at(mid + w, y + 0.48, depth),
    at(mid - w, y + 0.48, depth)
  )
}

// Store only the block number in the waypoint. Geometry stays out of saves.
function districtSelection(point) {
  const b = point[3] === 'building' && city.blocks[point[4]]
  return districtModels.has(b) ? b : null
}

// A map click intersects the ground behind a tower. Walk that ray from
// roof height back down through the existing spatial index, on clicks only.
function districtPick(x, z) {
  const lens = flightLens()
  const eyeY = lens.distance * lens.cp
  const dx = (centerX + lens.distance * lens.sp * lens.sa - x) / eyeY
  const dz = (centerZ + lens.distance * lens.sp * lens.ca - z) / eyeY
  for (let h = Math.min(126, eyeY - 1); h > 0; h -= 1.2) {
    const u = x + h * dx,
      v = z + h * dz
    for (const b of cell(u, v)[1]) {
      const m = districtModels.get(b)
      if (!m || !touches(u, v, b.b) || !inside(u, v, b[2])) continue
      if (signatureBuilding(b)) {
        if (h < 61) return b
        continue
      }
      if (aerialHeight(b[0]) < h) continue
      if (!m.mesh || !m.parts.length) return b
      for (const part of m.mesh) {
        if (h < aerialHeight(part.bottom) || h > aerialHeight(part.top)) continue
        part.bounds ??= part.ring.flatMap((p) => [p.x + b[2][0], p.y + b[2][1]])
        if (inside(u, v, part.bounds)) return b
      }
    }
  }
  return null
}

// Rank unobstructed views of the actual doorway. Prefer the far pavement
// on a narrow street. The player should face the selected facade.
function districtArrival(block, x, z) {
  const p = block[2],
    i = districtModels.get(block).edge * 2
  const a = atan2(p[i + 2] - p[i], p[i + 3] - p[i + 1])
  const nx = cos(a),
    nz = -sin(a)
  const sign = inside(x + nx * 0.16, z + nz * 0.16, p) ? -1 : 1
  let best,
    score = Infinity
  const ideal = clamp(block[0] * 0.78 + 7, 10, 35)
  for (const angle of [0, 0.22, -0.22, 0.44, -0.44, 0.72, -0.72]) {
    const dx = (nx * cos(angle) - nz * sin(angle)) * sign,
      dz = (nx * sin(angle) + nz * cos(angle)) * sign
    for (let d = 1; d <= ideal + 9; d++) {
      const u = x + dx * d,
        v = z + dz * d
      if (blocked(u, v, d > 3 ? 0.85 : 0)) break
      if (d < 4 || obstructed(u, v, 0.6)) continue
      const r = roadAt(u, v)
      const margin = r.d - r.w * 0.5
      if (margin < 0.7) continue
      // Allow for the chase camera and awnings behind the selected pavement.
      const tight = blocked(u + dx * 3, v + dz * 3, 1.75) || blocked(u + dx * 6, v + dz * 6, 1.75)
      const value =
        Math.abs(margin - 1.7) + Math.abs(ideal - d) * 0.66 + Math.abs(angle) * 7 + (tight ? 19 : 0)
      if (value < score) {
        score = value
        best = { x: u, z: v, a: atan2(-dx, dz) }
      }
    }
  }
  return best
}
