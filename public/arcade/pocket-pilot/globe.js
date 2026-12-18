import { vector, rad } from './rules.js'

// Orthographic view. Sample the bundled coastline texture once per visible
// pixel, and project the flight arc in the same camera coordinates.
export function globe(canvas) {
  const ctx = canvas.getContext('2d')
  const size = canvas.width,
    r = size / 2
  const frame = ctx.createImageData(size, size)
  const texture = new Image()
  let land,
    lon = 0,
    lat = 0,
    origin,
    arrival,
    drag,
    job
  texture.onload = () => {
    const source = document.createElement('canvas')
    source.width = texture.width
    source.height = texture.height
    const c = source.getContext('2d')
    c.drawImage(texture, 0, 0)
    land = c.getImageData(0, 0, source.width, source.height).data
    paint()
  }
  texture.src = '/arcade/pocket-pilot/land.svg'
  const norm = v => {
    const len = Math.hypot(...v)
    return v.map(x => x / len)
  }
  function paint() {
    if (!origin) return
    const sin = Math.sin(lat),
      cos = Math.cos(lat)
    const data = frame.data
    for (let row = 0; row < size; row++) {
      const y = (r - row - 0.5) / r
      const span = 1 - y * y
      for (let col = 0; col < size; col++) {
        const x = (col + 0.5 - r) / r
        if (x * x > span) continue
        const z = Math.sqrt(span - x * x)
        const u = ((lon + Math.atan2(x, z * cos - y * sin)) / rad + 540) % 360
        const v = 90 - Math.asin(Math.min(1, Math.max(-1, y * cos + z * sin))) / rad
        const pixel = 4 * (row * size + col)
        const offset = 4 * (Math.floor(u * 5) + Math.min(899, Math.floor(v * 5)) * 1800)
        const line = u % 15 < 0.44 || v % 15 < 0.44
        const light = 0.54 + 0.45 * z + 0.18 * y - 0.13 * x
        const edge = 45 * (1 - z) ** 3
        for (let k = 0; k < 3; k++)
          data[pixel + k] = (land?.[offset + k] ?? [4, 90, 131][k]) * light + edge + (line ? 22 : 0)
        data[pixel + 3] = 255
      }
    }
    ctx.putImageData(frame, 0, 0)
    const project = ([x, y, z]) => {
      const depth = x * Math.sin(lon) + z * Math.cos(lon)
      return [
        r + r * (x * Math.cos(lon) - z * Math.sin(lon)),
        r - r * (y * cos - depth * sin),
        depth * cos + y * sin
      ]
    }
    const mark = (point, color) => {
      const [x, y, z] = project(point)
      if (z < 0) return
      ctx.fillStyle = color
      ctx.strokeStyle = '#092542'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(x, y, 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    if (arrival) {
      ctx.beginPath()
      let visible = false
      for (let i = 0; i <= 60; i++) {
        const [x, y, z] = project(norm(origin.map((n, j) => n * (60 - i) + arrival[j] * i)))
        if (z >= 0) visible ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
        visible = z >= 0
      }
      ctx.strokeStyle = '#143b59'
      ctx.lineWidth = 8
      ctx.stroke()
      ctx.strokeStyle = '#ffd35e'
      ctx.lineWidth = 4
      ctx.stroke()
      mark(arrival, '#ffd35e')
    }
    mark(origin, '#ffffff')
  }
  function centre(animate) {
    cancelAnimationFrame(job)
    const point = arrival ? norm(origin.map((v, i) => v + arrival[i])) : origin
    const target = Math.atan2(point[0], point[2])
    const delta = Math.atan2(Math.sin(target - lon), Math.cos(target - lon))
    const startLon = lon,
      startLat = lat,
      start = performance.now()
    const duration = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 480 : 0
    function turn(now) {
      const t = duration ? 1 - (1 - Math.min(1, (now - start) / duration)) ** 3 : 1
      lon = startLon + delta * t
      lat = startLat + (Math.asin(point[1]) - startLat) * t
      paint()
      if (t < 1) job = requestAnimationFrame(turn)
      else lon = target
    }
    turn(start)
  }
  canvas.onpointerdown = e => {
    if (!e.isPrimary) return
    cancelAnimationFrame(job)
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, lon, lat }
  }
  canvas.onpointermove = e => {
    if (!drag || !e.isPrimary) return
    lon = (drag.lon + (drag.x - e.clientX) * 0.012) % (2 * Math.PI)
    lat = Math.max(-1.57, Math.min(1.57, drag.lat + (e.clientY - drag.y) * 0.012))
    cancelAnimationFrame(job)
    job = requestAnimationFrame(paint)
  }
  canvas.onlostpointercapture = () => {
    drag = null
    centre(true)
  }
  return (from, to) => {
    const animate = !!origin
    origin = vector(from)
    arrival = to && vector(to)
    centre(animate)
  }
}
