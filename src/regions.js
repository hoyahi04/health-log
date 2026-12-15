// 인체 부위 정의.
// 앞면·얼굴·장기 화면은 거울처럼 보여서, 보는 사람 기준 왼쪽이 몸의 '오른쪽'이에요.
// 뒷면은 보는 사람 기준 왼쪽이 몸의 '왼쪽'이에요.
// shape: ['ellipse', cx, cy, rx, ry] | ['rect', x, y, w, h, r] | ['path', d]

export const VIEWS = [
  { id: 'front', label: '앞면', viewBox: '20 0 160 445' },
  { id: 'back', label: '뒷면', viewBox: '20 0 160 445' },
  { id: 'face', label: '얼굴', viewBox: '10 0 180 240' },
  { id: 'organs', label: '장기', viewBox: '30 0 140 300' },
  { id: 'mouth', label: '치아', viewBox: '20 4 160 232' },
]

const mirrored = (view) => view !== 'back'

// 보는 사람 기준 왼쪽(viewerLeft=true)에 있는 부위가 몸의 어느 쪽인지
const sideOf = (view, viewerLeft) => ((viewerLeft === mirrored(view)) ? 'r' : 'l')
const sideName = { r: '오른쪽', l: '왼쪽' }

// 좌우 대칭 부위. leftShape 는 보는 사람 기준 왼쪽 도형, 오른쪽은 x=100 기준으로 뒤집어서 만들어요.
function mirrorShape(s) {
  if (s[0] === 'ellipse') return ['ellipse', 200 - s[1], s[2], s[3], s[4]]
  if (s[0] === 'rect') return ['rect', 200 - s[1] - s[3], s[2], s[3], s[4], s[5]]
  return ['path', s[1], !s[2]]
}
function pair(view, key, name, leftShape) {
  return [true, false].map((viewerLeft) => {
    const side = sideOf(view, viewerLeft)
    return {
      id: `${view}_${key}_${side}`,
      view,
      name: `${sideName[side]} ${name}`,
      shape: viewerLeft ? leftShape : mirrorShape(leftShape),
    }
  })
}
const one = (view, key, name, shape) => ({ id: `${view}_${key}`, view, name, shape })

// 팔다리는 앞/뒤 공통 위치
function limbs(view) {
  const f = view === 'front'
  return [
    ...pair(view, 'shoulder', '어깨', ['ellipse', 66, 90, 13, 10]),
    ...pair(view, 'upperarm', f ? '위팔(이두)' : '위팔(삼두)', ['rect', 46, 101, 16, 56, 8]),
    ...pair(view, 'elbow', '팔꿈치', ['ellipse', 50, 165, 8, 7]),
    ...pair(view, 'forearm', '아래팔', ['rect', 40, 174, 15, 52, 7]),
    ...pair(view, 'wrist', '손목', ['ellipse', 43, 232, 7, 4.5]),
    ...pair(view, 'hand', f ? '손바닥·손가락' : '손등', ['ellipse', 40, 251, 9.5, 13]),
    ...pair(view, 'thigh', f ? '허벅지 앞' : '허벅지 뒤', ['rect', 76, 222, 21, 82, 10]),
    ...pair(view, 'knee', f ? '무릎' : '오금', ['ellipse', 87, 314, 10, 9]),
    ...pair(view, 'shin', f ? '정강이' : '종아리', ['rect', 78, 326, 18, 76, 9]),
    ...pair(view, 'ankle', f ? '발목' : '아킬레스건', ['ellipse', 88, 409, 7.5, 5]),
    ...pair(view, 'foot', f ? '발등·발가락' : '발뒤꿈치', ['ellipse', 87, 424, 12, 7]),
  ]
}

const FRONT = [
  one('front', 'head', '머리', ['ellipse', 100, 36, 21, 25]),
  one('front', 'neck', '목 앞', ['rect', 90, 63, 20, 14, 5]),
  ...pair('front', 'chest', '가슴', ['rect', 73, 86, 26, 40, 9]),
  one('front', 'epigastric', '명치', ['rect', 85, 129, 30, 20, 7]),
  ...pair('front', 'flank', '옆구리', ['rect', 72, 129, 11, 46, 5]),
  one('front', 'belly', '배꼽 주변', ['rect', 85, 151, 30, 24, 7]),
  one('front', 'lowerbelly', '아랫배', ['rect', 77, 177, 46, 23, 9]),
  ...pair('front', 'groin', '사타구니', ['rect', 78, 202, 21, 16, 6]),
  ...limbs('front'),
]

const BACK = [
  one('back', 'head', '뒤통수', ['ellipse', 100, 36, 21, 25]),
  one('back', 'neck', '뒷목', ['rect', 90, 63, 20, 14, 5]),
  ...pair('back', 'scapula', '날개뼈', ['rect', 73, 86, 21, 38, 9]),
  one('back', 'upperspine', '등 가운데(척추)', ['rect', 96, 86, 8, 40, 4]),
  one('back', 'midback', '등 아래', ['rect', 75, 127, 50, 22, 7]),
  ...pair('back', 'lowback', '허리', ['rect', 75, 151, 24, 30, 8]),
  one('back', 'tailbone', '꼬리뼈', ['ellipse', 100, 189, 5, 7]),
  ...pair('back', 'buttock', '엉덩이', ['ellipse', 87, 203, 12, 16]),
  ...limbs('back'),
]

const FACE = [
  one('face', 'scalp', '머리·두피(두통)', ['ellipse', 100, 44, 52, 25]),
  one('face', 'forehead', '이마', ['rect', 60, 70, 80, 22, 10]),
  ...pair('face', 'temple', '관자놀이', ['ellipse', 41, 94, 8, 14]),
  ...pair('face', 'eye', '눈', ['ellipse', 76, 106, 13, 7]),
  ...pair('face', 'ear', '귀', ['ellipse', 27, 115, 9, 19]),
  one('face', 'nose', '코', ['path', 'M100 112 C 94 124, 89 136, 90 142 Q 100 149 110 142 C 111 136, 106 124, 100 112 Z']),
  ...pair('face', 'cheek', '볼', ['ellipse', 67, 138, 13, 13]),
  ...pair('face', 'jaw_joint', '턱관절', ['ellipse', 44, 146, 6, 10]),
  one('face', 'lips', '입·입술', ['ellipse', 100, 165, 19, 8]),
  one('face', 'teeth', '이·잇몸', ['rect', 88, 162, 24, 6, 3]),
  one('face', 'chin', '턱', ['ellipse', 100, 186, 22, 9]),
  one('face', 'throat', '목구멍(인후)', ['rect', 88, 206, 24, 18, 6]),
  ...pair('face', 'neck_side', '목 옆(림프절)', ['ellipse', 75, 214, 8, 10]),
]

const ORGANS = [
  one('organs', 'thyroid', '갑상선', ['path', 'M88 24 Q 94 18 100 24 Q 106 18 112 24 Q 112 32 104 31 L 96 31 Q 88 32 88 24 Z']),
  ...pair('organs', 'lung', '폐', ['path', 'M95 44 C 80 40, 62 56, 58 82 C 55 104, 58 118, 70 118 C 82 118, 92 112, 94 100 Z']),
  one('organs', 'esophagus', '식도', ['rect', 97, 34, 6, 64, 3]),
  one('organs', 'heart', '심장', ['path', 'M100 86 C 96 78, 108 76, 112 82 C 118 78, 128 84, 124 94 C 120 104, 110 110, 104 114 C 100 106, 96 96, 100 86 Z']),
  one('organs', 'liver', '간', ['path', 'M58 124 C 70 116, 102 116, 112 124 C 108 134, 96 138, 84 146 C 72 152, 60 148, 58 138 Z']),
  one('organs', 'gallbladder', '담낭', ['ellipse', 84, 148, 5, 6]),
  one('organs', 'stomach', '위', ['path', 'M108 126 C 120 118, 138 122, 138 136 C 138 152, 122 160, 110 156 C 102 152, 108 144, 114 140 C 110 136, 104 132, 108 126 Z']),
  one('organs', 'spleen', '비장', ['ellipse', 144, 132, 6, 11]),
  one('organs', 'pancreas', '췌장', ['path', 'M92 160 Q 110 154 136 158 Q 138 164 132 165 Q 110 166 94 167 Q 88 164 92 160 Z']),
  one('organs', 'colon', '대장', ['path', 'M68 176 C 68 168, 132 168, 132 176 L 134 228 C 134 236, 126 238, 122 232 L 122 184 L 78 184 L 78 232 C 74 238, 66 236, 66 228 Z']),
  ...pair('organs', 'kidney', '신장(콩팥)', ['path', 'M68 168 C 60 170, 58 188, 66 194 C 72 196, 74 190, 72 182 C 74 176, 74 168, 68 168 Z']),
  one('organs', 'small_intestine', '소장', ['ellipse', 100, 208, 20, 22]),
  one('organs', 'appendix', '맹장(충수)', ['ellipse', 74, 242, 4, 7]),
  one('organs', 'bladder', '방광', ['ellipse', 100, 250, 13, 9]),
  one('organs', 'genital', '생식기', ['ellipse', 100, 272, 10, 7]),
]

// 치아: 환자를 마주 보는 방향이라 보는 사람 기준 왼쪽이 몸의 오른쪽이에요.
function arcSeg(cx, cy, rx, ry, a0, a1, w) {
  const pt = (a, k) => {
    const t = (a * Math.PI) / 180
    return [(cx + (rx + k) * Math.cos(t)).toFixed(1), (cy + (ry + k) * Math.sin(t)).toFixed(1)]
  }
  const n = 8, outer = [], inner = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    outer.push(pt(a, w / 2)); inner.push(pt(a, -w / 2))
  }
  return 'M' + outer.map((p) => p.join(' ')).join(' L') + ' L' + inner.reverse().map((p) => p.join(' ')).join(' L') + ' Z'
}
function arch(jaw, cx, cy, ry, segs) {
  const jawName = jaw === 'upper' ? '위' : '아래'
  return segs.map(([a0, a1, key, side]) => ({
    id: `mouth_${jaw}_${key}${side ? '_' + side : ''}`,
    view: 'mouth',
    name: `${side ? sideName[side] + ' ' : ''}${jawName} ${{ wisdom: '사랑니 쪽', molar: '어금니', front: '앞니·송곳니' }[key]}`,
    shape: ['path', arcSeg(cx, cy, 58, ry, a0, a1, 20)],
  }))
}
const MOUTH = [
  ...arch('upper', 100, 88, 50, [[168, 190, 'wisdom', 'r'], [191, 235, 'molar', 'r'], [236, 304, 'front'], [305, 349, 'molar', 'l'], [350, 372, 'wisdom', 'l']]),
  ...arch('lower', 100, 150, 50, [[192, 170, 'wisdom', 'r'], [169, 125, 'molar', 'r'], [124, 56, 'front'], [55, 11, 'molar', 'l'], [10, -12, 'wisdom', 'l']]),
  one('mouth', 'palate', '입천장', ['ellipse', 100, 72, 26, 16]),
  one('mouth', 'tongue', '혀', ['ellipse', 100, 168, 26, 16]),
]

// 화면 밖 부위 (전신 증상)
const GENERAL = [{ id: 'general_whole', view: 'general', name: '전신(몸살·열·피로)', shape: null }]

export const REGIONS = [...FRONT, ...BACK, ...FACE, ...ORGANS, ...MOUTH, ...GENERAL]

// 예전 버전 부위 이름 (기존 기록 표시용)
const LEGACY = {
  front_upper: '가슴', front_mid: '배', front_pelvis: '골반·아랫배',
  back_upper: '등(위)', back_mid: '허리', back_pelvis: '엉덩이',
}
export const REGION_BY_ID = {
  ...Object.fromEntries(Object.entries(LEGACY).map(([id, name]) => [id, { id, name, view: id.split('_')[0], shape: null }])),
  ...Object.fromEntries(REGIONS.map((r) => [r.id, r])),
}

export const PAIN_TYPES = [
  '뻐근함', '찌릿함', '쑤심', '욱신거림', '저림', '결림', '당김', '따가움',
  '화끈거림', '가려움', '부음', '더부룩함', '메스꺼움', '속쓰림', '답답함', '어지러움', '피로감', '건조함', '기타',
]

export const INTENSITY_COLORS = ['#e2e8f0', '#fde68a', '#fbbf24', '#f97316', '#dc2626', '#7f1d1d']
export const INTENSITY_LABELS = ['', '살짝', '약간', '보통', '심함', '매우 심함']
