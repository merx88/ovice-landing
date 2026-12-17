// 장면 6: 스크롤 이야기가 끝난 뒤의 보통 페이지. 자주 묻는 질문(눌러서 펴는 칸)과 맨 아래.
// 접었다 펴기는 브라우저 기본(details/summary)이라 키보드(Tab, Enter·Space)와 화면 읽기 프로그램이 그대로 된다.
import { CONTACT, type Content } from '../content'
import { ComingSoon } from './ComingSoon'

export function Faq({ content }: { content: Content }) {
  const { faq, hero } = content
  return (
    <>
      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-6 bg-page px-5 pt-24 pb-20 md:px-10 md:pt-32">
        <div className="mx-auto max-w-3xl">
          <h2 id="faq-title" className="font-display text-[40px] leading-[1.05] font-semibold tracking-[-0.01em] md:text-[56px]">
            {faq.title}
          </h2>
          <div className="mt-10 border-t border-ink/10">
            {faq.items.map(({ question, answer }) => (
              <details key={question} className="group border-b border-ink/10">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-lg font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent md:text-xl [&::-webkit-details-marker]:hidden">
                  {question}
                  {/* 더하기 표시: 펴면 45도 돌아 ×가 된다. */}
                  <span aria-hidden className="relative size-5 shrink-0 text-ink-soft transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none">
                    <i className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-current" />
                    <i className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-current" />
                  </span>
                </summary>
                <p className="max-w-2xl pb-6 text-[17px] leading-relaxed text-ink-soft">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/10 bg-page px-5 py-10 md:px-10">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-3xl font-semibold">ovice</p>
            <p className="mt-1 text-sm text-ink-soft">{faq.footerLine}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <ComingSoon cta={hero.cta} platform={hero.platform} className="" />
            <a href="#top" className="inline-flex min-h-11 items-center text-sm font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              {faq.backToTop} ↑
            </a>
          </div>
        </div>
        {/* 연락처: Instagram(새 창)과 Gmail(메일 앱). */}
        <div className="mx-auto mt-8 flex max-w-3xl flex-col gap-1 border-t border-ink/10 pt-6 md:flex-row md:items-center md:gap-8">
          <h2 className="text-sm font-semibold text-ink-soft">{faq.contactTitle}</h2>
          <ul className="flex flex-wrap gap-x-6">
            <li>
              <a href={CONTACT.instagram.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-ink underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                <span className="text-ink-soft">Instagram</span> {CONTACT.instagram.label}
                <span className="sr-only">({faq.opensNewTab})</span>
                <span aria-hidden className="text-ink-soft">↗</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT.email}`} className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-ink underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                <span className="text-ink-soft">Gmail</span> {CONTACT.email}
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </>
  )
}
