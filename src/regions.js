// 인체 부위 정의. 앞면은 보는 사람 기준 왼쪽이 '오른쪽', 뒷면은 보는 사람 기준 왼쪽이 '왼쪽'이에요.
// shape: ['ellipse', cx, cy, rx, ry] | ['rect', x, y, w, h, r]

const L = 'viewer-left'
const R = 'viewer-right'

const sides = (view, side) => {
  // 사람 기준 좌우 이름
  if (view === 'front') return side === L ? '오른쪽' : '왼쪽'
  return side === L ? '왼쪽' : '오른쪽'
}

const pair = (view, key, name, leftShape, rightShape) => [
  { id: `${view}_${key}_${side(view, L)}`, view, name: `${sides(view, L)} ${name}`, shape: leftShape },
  { id: `${view}_${key}_${side(view, R)}`, view, name: `${sides(view, R)} ${name}`, shape: rightShape },
]
const side = (view, s) => (sides(view, s) === '오른쪽' ? 'r' : 'l')

function build(view) {
  const f = view === 'front'
  return [
    { id: `${view}_head`, view, name: f ? '머리·얼굴' : '뒷머리', shape: ['ellipse', 100, 40, 26, 32] },
    { id: `${view}_neck`, view, name: f ? '목(앞)' : '뒷목', shape: ['rect', 88, 70, 24, 18, 6] },
    ...pair(view, 'shoulder', '어깨', ['ellipse', 60, 98, 18, 13], ['ellipse', 140, 98, 18, 13]),
    { id: `${view}_upper`, view, name: f ? '가슴' : '등(위)', shape: ['rect', 72, 88, 56, 52, 12] },
    { id: `${view}_mid`, view, name: f ? '배' : '허리', shape: ['rect', 74, 142, 52, 44, 10] },
    { id: `${view}_pelvis`, view, name: f ? '골반·아랫배' : '엉덩이', shape: ['rect', 72, 188, 56, 34, 12] },
    ...pair(view, 'upperarm', '위팔', ['rect', 38, 110, 20, 60, 9], ['rect', 142, 110, 20, 60, 9]),
    ...pair(view, 'elbow', '팔꿈치', ['ellipse', 46, 178, 10, 9], ['ellipse', 154, 178, 10, 9]),
    ...pair(view, 'forearm', '아래팔', ['rect', 34, 188, 18, 54, 8], ['rect', 148, 188, 18, 54, 8]),
    ...pair(view, 'hand', f ? '손' : '손등', ['ellipse', 42, 258, 11, 15], ['ellipse', 158, 258, 11, 15]),
    ...pair(view, 'thigh', f ? '허벅지(앞)' : '허벅지(뒤)', ['rect', 74, 224, 25, 84, 11], ['rect', 101, 224, 25, 84, 11]),
    ...pair(view, 'knee', f ? '무릎' : '오금', ['ellipse', 86, 318, 12, 11], ['ellipse', 114, 318, 12, 11]),
    ...pair(view, 'shin', f ? '정강이' : '종아리', ['rect', 76, 331, 21, 80, 10], ['rect', 103, 331, 21, 80, 10]),
    ...pair(view, 'foot', f ? '발' : '발뒤꿈치', ['ellipse', 86, 424, 13, 9], ['ellipse', 114, 424, 13, 9]),
  ]
}

export const REGIONS = [...build('front'), ...build('back')]
export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r]))

export const PAIN_TYPES = ['뻐근함', '찌릿함', '쑤심', '욱신거림', '저림', '당김', '가려움', '기타']

// 강도 1~5 색
export const INTENSITY_COLORS = ['#e9edf1', '#fde68a', '#fbbf24', '#f97316', '#dc2626', '#7f1d1d']
export const INTENSITY_LABELS = ['', '살짝', '약간', '보통', '심함', '매우 심함']
