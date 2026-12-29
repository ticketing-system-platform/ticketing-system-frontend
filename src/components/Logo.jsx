import { useId } from 'react'
import { Link } from 'react-router'

// Satu halaman dapat menampilkan monogram di navbar dan kartu akun sekaligus.
function Monogram() {
  const gold = useId()

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      width="100"
      height="100"
      className="size-[1.5em] shrink-0"
      fill={`url(#${gold})`}
    >
      <defs>
        <linearGradient id={gold} x2="45%" y2="100%">
          <stop stopColor="var(--logo-gold)" />
          <stop offset="48%" stopColor="var(--logo-light)" />
          <stop offset="100%" stopColor="var(--logo-shadow)" />
        </linearGradient>
      </defs>
      <path d="M50 1 54 9 50 22 46 9Z M36 5 42 10 43 22 36 13Z M64 5 58 10 57 22 64 13Z M23 12 31 14 36 23 26 19Z M77 12 69 14 64 23 74 19Z" />
      <path d="M16 29H54L50 35H39V74H32V35H22L16 41Z M60 29H84V41L78 35H60V48H78L74 54H60V68H78L84 62V74H53V39Z" />
      <path d="M4 26 16 14 18 18 8 28V75L21 88H40L42 92H19L4 77Z M96 26 84 14 82 18 92 28V75L79 88H60L58 92H81L96 77Z M50 82 54.5 90.5 50 99 45.5 90.5Z" />
    </svg>
  )
}

const sizes = {
  default: 'text-[1.625rem] sm:text-[1.875rem]',
  navbar: 'text-[1.25rem] min-[360px]:text-[1.4rem] min-[400px]:text-[1.55rem] sm:text-[1.875rem]',
  compact: 'text-[1.375rem]',
  symbol: 'text-[2.75rem]',
}

export default function Logo({ variant = 'default' }) {
  return (
    <Link
      to="/"
      aria-label="TiketEvent – Beranda"
      className={`inline-flex min-h-11 shrink-0 items-center gap-[0.35em] rounded-sm font-display leading-none font-bold text-ink ${sizes[variant]}`}
    >
      <Monogram />
      {variant !== 'symbol' && (
        <span className="tracking-[0.045em] [font-variant-caps:small-caps]">
          Tiket<span className="text-(--logo-gold)">Event</span>
        </span>
      )}
    </Link>
  )
}
