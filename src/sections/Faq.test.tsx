import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CONTENT } from '../content'
import { Faq } from './Faq'

describe('자주 묻는 질문', () => {
  it('질문마다 접었다 펴는 칸이 하나씩 있고, 처음엔 모두 접혀 있다', () => {
    const { container } = render(<Faq content={CONTENT.ko} />)
    const items = container.querySelectorAll('details')
    expect(items).toHaveLength(CONTENT.ko.faq.items.length)
    items.forEach((item) => expect(item.open).toBe(false))
  })

  it('제목이 있고, 이야기 건너뛰기 링크가 가리키는 자리(#faq)다', () => {
    render(<Faq content={CONTENT.ko} />)
    const heading = screen.getByRole('heading', { level: 2, name: CONTENT.ko.faq.title })
    expect(heading.closest('section')).toHaveAttribute('id', 'faq')
  })

  it('질문을 누르면 답이 펼쳐진다', () => {
    const { container } = render(<Faq content={CONTENT.ko} />)
    const first = CONTENT.ko.faq.items[0]
    fireEvent.click(screen.getByText(first.question))
    expect(container.querySelector('details')?.open).toBe(true)
    expect(screen.getByText(first.answer)).toBeVisible()
  })

  it('맨 아래에 연락처: Instagram은 새 창, Gmail은 메일 쓰기', () => {
    render(<Faq content={CONTENT.ko} />)
    const insta = screen.getByRole('link', { name: /not_karrot_dev/ })
    expect(insta).toHaveAttribute('href', 'https://www.instagram.com/not_karrot_dev/')
    expect(insta).toHaveAttribute('target', '_blank')
    expect(insta).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByRole('link', { name: /wjang07@gmail\.com/ })).toHaveAttribute('href', 'mailto:wjang07@gmail.com')
  })

  it('맨 아래에 곧 나와요와 macOS가 다시 있다', () => {
    render(<Faq content={CONTENT.ko} />)
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveTextContent(CONTENT.ko.hero.cta)
    expect(footer).toHaveTextContent('macOS')
  })
})

describe('언어 바꾸기', () => {
  it('한국어 페이지에는 영어로 가는 링크, 영어 페이지에는 한국어로 가는 링크가 있다', async () => {
    const { App } = await import('../App')
    const { unmount } = render(<App lang="ko" />)
    const toEn = screen.getByRole('link', { name: CONTENT.ko.langSwitch.label })
    expect(toEn).toHaveAttribute('href', '/en/')
    expect(toEn).toHaveAttribute('hreflang', 'en')
    expect(toEn).toHaveAttribute('lang', 'en')
    unmount()
    render(<App lang="en" />)
    const toKo = screen.getByRole('link', { name: CONTENT.en.langSwitch.label })
    expect(toKo).toHaveAttribute('href', '/')
    expect(toKo).toHaveAttribute('lang', 'ko')
  })
})
