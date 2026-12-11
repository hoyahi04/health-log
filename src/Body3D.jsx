import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { REGION_BY_ID } from './regions.js'

// 3D 인체 모델: MakeHuman 기본 메시 (CC0). 부위 구분은 scripts/segment.py 로 미리 계산해 두었어요.
const SKIN = new THREE.Color('#e3b9a0')
const SELECT = new THREE.Color('#3b82f6')
const DEBUG = typeof location !== 'undefined' && location.search.includes('debug')

let cache = null
async function loadModel() {
  if (cache) return cache
  const base = import.meta.env.BASE_URL
  const [buf, regions] = await Promise.all([
    fetch(base + 'models/body.bin').then((r) => r.arrayBuffer()),
    fetch(base + 'models/body-regions.json').then((r) => r.json()),
  ])
  const [nv, nt] = new Uint32Array(buf, 0, 3)
  let off = 12
  const pos = new Float32Array(buf, off, nv * 3); off += nv * 12
  const idx = new Uint16Array(buf, off, nt * 3); off += nt * 6
  const treg = new Uint8Array(buf, off, nt)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  g.computeVertexNormals()
  const geo = g.toNonIndexed()
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nt * 9), 3))
  geo.translate(0, 0, -0.3)
  cache = { geo, treg, regions }
  return cache
}

const PRESETS = {
  front: [0, 1, 36],
  back: [0, 1, -36],
  left: [36, 1, 0],
  right: [-36, 1, 0],
  face: [0, 7.9, 9.5],
}
const PRESET_TARGET = { face: [0, 7.75, 0.6] }

export default function Body3D({ fills = {}, selected, onSelect, height = 520 }) {
  const mountRef = useRef(null)
  const st = useRef({})
  const [hover, setHover] = useState(null)
  const [status, setStatus] = useState('loading')
  const propsRef = useRef({ fills, selected, onSelect })
  propsRef.current = { fills, selected, onSelect }

  const paint = () => {
    const s = st.current
    if (!s.mesh) return
    const { treg, regions } = s.model
    const col = s.mesh.geometry.attributes.color
    const { fills, selected } = propsRef.current
    const tmp = new THREE.Color()
    const perRegion = regions.map((id, i) => {
      if (DEBUG) return new THREE.Color().setHSL((i * 0.618) % 1, 0.6, 0.55)
      const c = SKIN.clone()
      if (fills[id]) c.lerp(tmp.set(fills[id]), 0.85)
      if (id === selected) c.lerp(SELECT, 0.45)
      if (id === s.hover) c.offsetHSL(0, 0, 0.08)
      return c
    })
    for (let t = 0; t < treg.length; t++) {
      const c = perRegion[treg[t]]
      for (let k = 0; k < 3; k++) col.setXYZ(t * 3 + k, c.r, c.g, c.b)
    }
    col.needsUpdate = true
    s.render()
  }

  useEffect(() => {
    const el = mountRef.current
    const s = st.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200)
    camera.position.set(...PRESETS.front)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 0.2, 0)
    controls.enablePan = false
    controls.minDistance = 6
    controls.maxDistance = 55
    controls.enableDamping = true
    scene.add(new THREE.HemisphereLight('#ffffff', '#b9a99c', 1.6))
    const key = new THREE.DirectionalLight('#ffffff', 1.6)
    key.position.set(10, 20, 25)
    scene.add(key)
    const rim = new THREE.DirectionalLight('#dbe7ff', 0.9)
    rim.position.set(-15, 10, -20)
    scene.add(rim)

    let raf = 0
    const render = () => renderer.render(scene, camera)
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (controls.update()) render()
    }
    Object.assign(s, { renderer, scene, camera, controls, render })

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      render()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    controls.addEventListener('change', render)

    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const pick = (ev) => {
      if (!s.mesh) return null
      const r = renderer.domElement.getBoundingClientRect()
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      const hit = ray.intersectObject(s.mesh)[0]
      return hit ? s.model.regions[s.model.treg[hit.faceIndex]] : null
    }
    let down = null
    const onDown = (ev) => { down = [ev.clientX, ev.clientY] }
    const onUp = (ev) => {
      if (!down) return
      const moved = Math.hypot(ev.clientX - down[0], ev.clientY - down[1])
      down = null
      if (moved > 6) return
      const id = pick(ev)
      if (id) propsRef.current.onSelect?.(id)
    }
    const onMove = (ev) => {
      if (ev.pointerType !== 'mouse' || ev.buttons) return
      const id = pick(ev)
      if (id !== s.hover) {
        s.hover = id
        setHover(id)
        paint()
      }
    }
    const onLeave = () => { s.hover = null; setHover(null); paint() }
    const cv = renderer.domElement
    cv.addEventListener('pointerdown', onDown)
    cv.addEventListener('pointerup', onUp)
    cv.addEventListener('pointermove', onMove)
    cv.addEventListener('pointerleave', onLeave)

    loadModel()
      .then((model) => {
        const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 })
        const mesh = new THREE.Mesh(model.geo, mat)
        scene.add(mesh)
        Object.assign(s, { mesh, model })
        setStatus('ready')
        paint()
      })
      .catch(() => setStatus('error'))
    loop()
    resize()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      controls.dispose()
      if (s.mesh) { scene.remove(s.mesh); s.mesh.material.dispose() }
      renderer.dispose()
      el.removeChild(cv)
      st.current = {}
    }
  }, [])

  useEffect(paint, [fills, selected])

  const go = (name) => {
    const s = st.current
    if (!s.camera) return
    s.camera.position.set(...PRESETS[name])
    s.controls.target.set(...(PRESET_TARGET[name] || [0, 0.2, 0]))
    s.controls.update()
    s.render()
  }

  return (
    <div className="body3d">
      <div className="body3d-canvas" ref={mountRef} style={{ height }} />
      {status === 'loading' && <div className="body3d-msg">3D 모델 불러오는 중…</div>}
      {status === 'error' && <div className="body3d-msg">3D 모델을 불러오지 못했어요.</div>}
      {hover && <div className="body3d-hover">{REGION_BY_ID[hover]?.name || hover}</div>}
      <div className="body3d-btns">
        {[['front', '앞'], ['back', '뒤'], ['right', '오른쪽'], ['left', '왼쪽'], ['face', '얼굴']].map(([k, l]) => (
          <button key={k} type="button" onClick={() => go(k)}>{l}</button>
        ))}
      </div>
      <p className="hint center">드래그해서 돌리고, 휠이나 두 손가락으로 확대해요. 부위를 누르면 기록할 수 있어요.</p>
    </div>
  )
}
