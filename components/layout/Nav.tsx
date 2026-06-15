import Link from 'next/link'

// The sieve mark — four lines tapering left to right
function SieveMark() {
  return (
    <div className="flex flex-col justify-center gap-[3.5px] w-[22px] h-[22px]" aria-hidden="true">
      <span className="block h-[1.5px] w-full bg-purple-800 rounded-full" />
      <span className="block h-[1.5px] w-[75%] bg-purple-800 rounded-full" />
      <span className="block h-[1.5px] w-[50%] bg-purple-800 rounded-full" />
      <span className="block h-[1.5px] w-[30%] bg-purple-800 rounded-full" />
    </div>
  )
}

export function Nav() {
  return (
    <header className="w-full bg-white border-b border-rule">
      <div className="max-w-content mx-auto px-6 h-14 flex items-center">
        <Link
          href="/"
          className="flex items-center gap-[9px] outline-none focus-visible:ring-2 focus-visible:ring-purple-700 rounded"
          aria-label="Ceeve home"
        >
          <SieveMark />
          <span className="font-sans text-[17px] font-medium tracking-[-0.02em] text-ink">
            ceeve
          </span>
        </Link>
      </div>
    </header>
  )
}
