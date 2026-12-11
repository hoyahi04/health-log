import { REGIONS } from './regions.js'

function Shape({ shape, ...props }) {
  if (shape[0] === 'ellipse') {
    const [, cx, cy, rx, ry] = shape
    return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} {...props} />
  }
  const [, x, y, w, h, r] = shape
  return <rect x={x} y={y} width={w} height={h} rx={r} {...props} />
}

// fills: regionId -> color, selected: regionId, onSelect(regionId), titles: regionId -> tooltip
export default function BodyMap({ view, fills = {}, selected, onSelect, titles = {} }) {
  const regions = REGIONS.filter((r) => r.view === view)
  return (
    <svg className="bodymap" viewBox="20 0 160 445" role="img" aria-label={view === 'front' ? '앞면 인체' : '뒷면 인체'}>
      {regions.map((r) => (
        <Shape
          key={r.id}
          shape={r.shape}
          className={'region' + (selected === r.id ? ' selected' : '') + (onSelect ? ' clickable' : '')}
          fill={fills[r.id] || '#e9edf1'}
          onClick={onSelect ? () => onSelect(r.id) : undefined}
        >
          <title>{titles[r.id] || r.name}</title>
        </Shape>
      ))}
      <text x="100" y="442" textAnchor="middle" className="bodymap-label">
        {view === 'front' ? '앞' : '뒤'}
      </text>
    </svg>
  )
}
