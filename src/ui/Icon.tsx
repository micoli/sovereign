const PATHS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  chat: 'M4 5h16v11H11l-5 4v-4H4z',
  scores: 'M5 20v-7M12 20V5M19 20v-10',
  decrees: 'M7 4h10v16H7zM10 9h4M10 13h4',
  close: 'M6 6l12 12M18 6L6 18',
} as const

export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)
