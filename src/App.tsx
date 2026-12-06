import { CONTENT, type Lang } from './content'
import { Faq } from './sections/Faq'
import { Mark } from './sections/Mark'
import { Story } from './sections/Story'

export function App({ lang }: { lang: Lang }) {
  const content = CONTENT[lang]
  const other = content.langSwitch
  return (
    <main id="top">
      {/* 키보드로 들어온 사람만 보이는 링크: 긴 스크롤 이야기를 건너뛴다. */}
      <a
        href="#faq"
        className="sr-only z-50 rounded-full bg-ink text-sm font-semibold text-page focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:px-5 focus:py-3 focus:outline-2 focus:outline-offset-2 focus:outline-accent"
      >
        {content.faq.skipStory}
      </a>
      {/* 왼쪽 위: 검은 ovice 아이콘. 누르면 맨 위로. */}
      <a
        href="#top"
        aria-label="ovice"
        className="fixed top-4 left-4 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-page/80 text-ink shadow-[0_2px_10px_rgba(0,0,0,0.06)] backdrop-blur hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:top-6 md:left-6"
      >
        <Mark className="h-8 w-8" />
      </a>
      {/* 다른 언어 페이지로: 오른쪽 위에 늘 떠 있다. 자동으로 넘기지 않고 고르게 둔다. */}
      <a
        href={other.href}
        hrefLang={other.hreflang}
        lang={other.hreflang}
        className="fixed top-4 right-4 z-40 inline-flex min-h-11 items-center rounded-full bg-page/80 px-4 text-sm font-semibold text-ink shadow-[0_2px_10px_rgba(0,0,0,0.06)] backdrop-blur hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:top-6 md:right-6"
      >
        {other.label}
      </a>
      <Story content={content} />
      <Faq content={content} />
    </main>
  )
}
