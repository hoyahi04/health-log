import { REGIONS, VIEWS } from './regions.js'

function Shape({ shape, ...props }) {
  if (shape[0] === 'ellipse') {
    const [, cx, cy, rx, ry] = shape
    return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} {...props} />
  }
  if (shape[0] === 'path') {
    const [, d, flip] = shape
    return <path d={d} transform={flip ? 'translate(200 0) scale(-1 1)' : undefined} {...props} />
  }
  const [, x, y, w, h, r] = shape
  return <rect x={x} y={y} width={w} height={h} rx={r} {...props} />
}

// 점들을 부드러운 곡선(Catmull-Rom → Bezier)으로 이어 닫힌 경로를 만들어요
function smoothClosed(pts) {
  const n = pts.length
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`
  }
  return d + 'Z'
}
const withMirror = (half) => [...half, ...half.slice().reverse().map(([x, y]) => [200 - x, y])]

// 몸 왼쪽 절반 윤곽 (보는 사람 기준), 목 위에서 시작해 다리 안쪽에서 끝나요
const BODY_HALF = [
  [93, 58], [91, 74], [78, 80], [63, 83], [53, 91], [45, 104], [41, 130], [39, 160], [35, 192],
  [32, 228], [29, 246], [30, 262], [37, 270], [47, 266], [51, 252], [53, 236], [57, 200], [61, 168],
  [64, 140], [66, 114], [70, 122], [71, 150], [72, 180], [70, 206], [72, 240], [74, 300], [76, 330],
  [79, 384], [80, 406], [74, 420], [73, 432], [80, 436], [97, 434], [98, 418], [98, 400], [98, 330],
  [99, 300], [99.5, 232],
]
const BODY_PATH = smoothClosed(withMirror(BODY_HALF))

const TORSO_HALF = [
  [88, 8], [86, 30], [64, 38], [50, 52], [47, 90], [50, 140], [52, 190], [49, 238], [56, 268], [78, 288], [99, 292],
]
const TORSO_PATH = smoothClosed(withMirror(TORSO_HALF))

function Silhouette({ view }) {
  if (view === 'front' || view === 'back') {
    return (
      <g className="silhouette">
        <ellipse cx="100" cy="36" rx="24" ry="28" />
        <path d={BODY_PATH} />
      </g>
    )
  }
  if (view === 'face') {
    return (
      <g className="silhouette">
        <rect x="70" y="180" width="60" height="58" rx="10" />
        <ellipse cx="100" cy="108" rx="70" ry="92" />
        <ellipse cx="27" cy="115" rx="12" ry="22" />
        <ellipse cx="173" cy="115" rx="12" ry="22" />
      </g>
    )
  }
  if (view === 'mouth') {
    return (
      <g className="mouth-labels">
        <text x="100" y="16" textAnchor="middle">윗니</text>
        <text x="100" y="232" textAnchor="middle">아랫니</text>
        <text x="24" y="122" textAnchor="start">← 내 오른쪽</text>
        <text x="176" y="122" textAnchor="end">내 왼쪽 →</text>
      </g>
    )
  }
  if (view === 'organs') {
    return (
      <g className="silhouette">
        <path d={TORSO_PATH} />
      </g>
    )
  }
  return null
}

// fills: regionId -> color, selected: regionId, onSelect(regionId), titles: regionId -> tooltip
export default function BodyMap({ view, fills = {}, selected, onSelect, titles = {}, showLabel = true }) {
  const v = VIEWS.find((x) => x.id === view)
  const regions = REGIONS.filter((r) => r.view === view)
  const [vx, vy, vw, vh] = v.viewBox.split(' ').map(Number)
  return (
    <svg className={'bodymap view-' + view} viewBox={v.viewBox} role="img" aria-label={v.label}>
      <Silhouette view={view} />
      {regions.map((r) => (
        <Shape
          key={r.id}
          shape={r.shape}
          className={'region' + (selected === r.id ? ' selected' : '') + (onSelect ? ' clickable' : '') + (fills[r.id] ? ' filled' : '')}
          fill={fills[r.id] || undefined}
          onClick={onSelect ? () => onSelect(r.id) : undefined}
        >
          <title>{titles[r.id] || r.name}</title>
        </Shape>
      ))}
      {showLabel && (view === 'front' || view === 'back') && (
        <text x={vx + vw / 2} y={vy + vh - 2} textAnchor="middle" className="bodymap-label">
          {v.label}
        </text>
      )}
    </svg>
  )
}
