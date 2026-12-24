import { cn } from '../lib/ui'

// 작은 픽셀 아트 아이콘. 문자 격자로 그린다: '#' = 현재 글자색, 그 외 문자는 palette 색.
const BALL = '#dff26b'
const ICONS: Record<string, { rows: string[]; palette?: Record<string, string> }> = {
  ball: {
    rows: [
      '....####....',
      '..##yyyy##..',
      '.#wyyyyyyw#.',
      '.#ywyyyywy#.',
      '#yyywyywyyy#',
      '#yyywyywyyy#',
      '#yyywyywyyd#',
      '#yyywyywydd#',
      '.#ywyyyywd#.',
      '.#wyyyyyyw#.',
      '..##ddyd##..',
      '....####....',
    ],
    palette: { '#': '#4a4560', y: BALL, w: '#ffffff', d: '#c2d94e' },
  },
  home: {
    rows: [
      '....#....',
      '...###...',
      '..#####..',
      '.#######.',
      '#########',
      '.##...##.',
      '.##.#.##.',
      '.##.#.##.',
      '.#######.',
    ],
  },
  calendar: {
    rows: [
      '.#.....#.',
      '#########',
      '#.......#',
      '#########',
      '#.#.#.#.#',
      '#.......#',
      '#.#.#.#.#',
      '#.......#',
      '#########',
    ],
  },
  plus: {
    rows: [
      '...###...',
      '...###...',
      '...###...',
      '#########',
      '#########',
      '#########',
      '...###...',
      '...###...',
      '...###...',
    ],
  },
  people: {
    rows: [
      '...###...',
      '..#####..',
      '..#####..',
      '...###...',
      '.........',
      '.#######.',
      '#########',
      '#########',
      '#########',
    ],
  },
  coin: {
    rows: [
      '..#####..',
      '.#.....#.',
      '#...#...#',
      '#..###..#',
      '#...#...#',
      '#..###..#',
      '#...#...#',
      '.#.....#.',
      '..#####..',
    ],
  },
  up: {
    rows: ['....#....', '...#.#...', '..#...#..', '.#.....#.', '#.......#'],
  },
  heart: {
    rows: [
      '.##...##.',
      '####.####',
      '#########',
      '#########',
      '.#######.',
      '..#####..',
      '...###...',
      '....#....',
    ],
  },
}

export type PixelName = keyof typeof ICONS

export function Px({
  name,
  size = 18,
  className,
}: {
  name: PixelName
  size?: number
  className?: string
}) {
  const { rows, palette } = ICONS[name]
  const w = rows[0].length,
    h = rows.length
  const rects: JSX.Element[] = []
  rows.forEach((row, y) => {
    // 같은 색이 이어지는 칸은 하나의 사각형으로 합친다
    for (let x = 0; x < w;) {
      const ch = row[x]
      let end = x + 1
      while (end < w && row[end] === ch) end++
      if (ch !== '.') {
        const fill = palette?.[ch] ?? 'currentColor'
        rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} fill={fill} />)
      }
      x = end
    }
  })
  return (
    <svg
      className={cn('inline-block flex-none align-middle [image-rendering:pixelated]', className)}
      width={size}
      height={(size * h) / w}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rects}
    </svg>
  )
}
