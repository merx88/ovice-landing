import { CONTENT, type Lang } from './content'
import { Faq } from './sections/Faq'
import { Story } from './sections/Story'

export function App({ lang }: { lang: Lang }) {
  const content = CONTENT[lang]
  return (
    <main id="top">
      {/* 키보드로 들어온 사람만 보이는 링크: 긴 스크롤 이야기를 건너뛴다. */}
      <a
        href="#faq"
        className="sr-only z-50 rounded-full bg-ink text-sm font-semibold text-page focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:px-5 focus:py-3 focus:outline-2 focus:outline-offset-2 focus:outline-accent"
      >
        {content.faq.skipStory}
      </a>
      <Story content={content} />
      <Faq content={content} />
    </main>
  )
}
