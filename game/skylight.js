// Cache how much of the sky the static architecture blocks at street level.
// The four channels measure coverage at successive heights. Averaging heights
// directly would let one tall mast darken an entire entrance.
// At 0.5 m per texel, moving 32 m preserves alignment through mip 6.
function skyPatchCenter(x, z) {
  return [Math.round(x / 32) * 32, Math.round(z / 32) * 32]
}
function createSkylight(T, renderer, scene) {
  if (!renderer.capabilities.isWebGL2) return null
  const camera = new T.OrthographicCamera(-128, 128, 128, -128, 1, 190)
  camera.rotation.x = -Math.PI / 2
  camera.layers.set(1)
  const target = new T.WebGLRenderTarget(512, 512, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    stencilBuffer: false,
  })
  const bands = `vec4 coverage(float y) {
    return clamp((y-vec4(.24,1.7,5.75,15.))/vec4(1.46,4.05,9.25,25.),0.,1.);
  }`
  const heights = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying float height;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      height=p.y;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `varying float height;
    ${bands}
    void main(){gl_FragColor=coverage(height);}`,
  })
  const center = new T.Vector2(Infinity, Infinity)
  const shade = `
    uniform sampler2D skyPatch;
    uniform vec2 patchCenter;
    varying vec3 patchPosition;
    ${bands}
    vec3 sheltered(vec3 rgb,vec3 n){
      vec3 p=patchPosition;
      vec2 delta=p.xz-patchCenter;
      // Fade relative to the eye so recentering the cache cannot move the fade.
      float edge=length(p.xz-cameraPosition.xz);
      float blend=(1.-smoothstep(64.,86.,edge))*(1.-smoothstep(24.,40.,p.y));
      if(blend<=0.) return rgb;
      vec2 uv=vec2(.5)+delta*vec2(1.,-1.)/256.;
      vec2 dir=n.xz*vec2(1.,-1.)/256.;
      // Probe away from the wall to avoid treating a building as its own
      // neighbour. Higher mip levels give a wider, softer penumbra.
      vec4 nearField=textureLod(skyPatch,uv+dir*.51,.72).rgba;
      vec4 middle=textureLod(skyPatch,uv+dir*1.32,2.32).rgba;
      vec4 farField=textureLod(skyPatch,uv+dir*3.48,3.84).rgba;
      vec4 above=coverage(p.y+.14);
      vec4 occluded=max(vec4(0.),nearField*.38+middle*.37+farField*.25-above);
      float amount=dot(occluded,vec4(.96,.81,.61,.40));
      amount+=.45*max(0.,-n.y);
      return rgb*mix(vec3(1.),vec3(.21,.24,.29),blend*(1.-exp(-amount)));
    }`
  const seen = new WeakSet()
  function receive(material, ground = false) {
    if (seen.has(material)) return
    seen.add(material)
    const prepare = material.onBeforeCompile
    const normal = ground
      ? 'vec3(0.,1.,0.)'
      : material.isMeshLambertMaterial
        ? 'inverseTransformDirection(normal,viewMatrix)'
        : 'normalize(cross(dFdx(patchPosition),dFdy(patchPosition)))'
    const key = material.customProgramCacheKey() + normal
    material.customProgramCacheKey = () => key
    material.onBeforeCompile = function (shader, gl) {
      prepare.call(this, shader, gl)
      shader.uniforms.skyPatch = { value: target.texture }
      shader.uniforms.patchCenter = { value: center }
      // Only the street camera has a shadow-casting light. The aerial scene
      // reuses the meshes and keeps its own baked shadows.
      shader.vertexShader =
        '#ifdef USE_SHADOWMAP\nvarying vec3 patchPosition;\n#endif\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n#ifdef USE_SHADOWMAP\npatchPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\n'
        )
      shader.fragmentShader =
        '#ifdef USE_SHADOWMAP\n' +
        shade +
        '\n#endif\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `#ifdef USE_SHADOWMAP
          outgoingLight=sheltered(outgoingLight,${normal});
         #endif
         #include <opaque_fragment>`
        )
    }
  }
  const clear = new T.Color()
  let dirty = true
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
  // Link the height pass ahead of its first use, under the same target.
  function prepare() {
    const probe = new T.Mesh(new T.PlaneGeometry(1, 1), heights),
      oldTarget = renderer.getRenderTarget(),
      oldShadow = renderer.shadowMap.enabled
    renderer.shadowMap.enabled = false
    renderer.setRenderTarget(target)
    renderer.compile(probe, camera, scene)
    renderer.setRenderTarget(oldTarget)
    renderer.shadowMap.enabled = oldShadow
    probe.geometry.dispose()
  }
  function update(x, z) {
    if (!dirty && Math.abs(center.x - x) < 25 && Math.abs(center.y - z) < 25) return false
    center.set(...skyPatchCenter(x, z))
    camera.position.set(center.x, 160, center.y)
    const saved = scene.overrideMaterial,
      oldTarget = renderer.getRenderTarget(),
      oldShadow = renderer.shadowMap.enabled,
      alpha = renderer.getClearAlpha()
    renderer.getClearColor(clear)
    try {
      renderer.shadowMap.enabled = false
      renderer.setClearColor(0, 0)
      renderer.setRenderTarget(target)
      scene.overrideMaterial = heights
      renderer.render(scene, camera)
      dirty = false
      return true
    } finally {
      scene.overrideMaterial = saved
      renderer.setRenderTarget(oldTarget)
      renderer.setClearColor(clear, alpha)
      renderer.shadowMap.enabled = oldShadow
    }
  }
  function loaded(x, z, size) {
    if (
      Math.abs(center.x - x - size / 2) < 128 + size / 2 &&
      Math.abs(center.y - z - size / 2) < 128 + size / 2
    )
      dirty = true
  }
  return { receive, loaded, prepare, update }
}
