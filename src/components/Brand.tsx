import logoUrl from '../assets/brand/web/logo.png'

export const Brand = () => (
  <span className="flex min-w-0 items-center gap-7">
    <img className="h-30 w-auto flex-none object-contain" src={logoUrl} alt="코트부자" />
    <span className="truncate text-11 text-mute">코트는 부자, 관리는 스마트하게</span>
  </span>
)
