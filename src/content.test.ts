import { describe, expect, it } from 'vitest'
import { CONTENT } from './content'

describe('페이지 글', () => {
  it('한국어와 영어의 말풍선 수가 같다', () => {
    expect(CONTENT.en.bubbles.length).toBe(CONTENT.ko.bubbles.length)
  })

  it('비어 있는 글이 없다', () => {
    for (const lang of ['ko', 'en'] as const) {
      for (const text of Object.values(CONTENT[lang].hero)) expect(text.trim()).not.toBe('')
      for (const text of CONTENT[lang].bubbles) expect(text.trim()).not.toBe('')
    }
  })

  it('자주 묻는 질문: 한국어와 영어의 질문 수가 같고, 빈 질문·답이 없다', () => {
    expect(CONTENT.en.faq.items.length).toBe(CONTENT.ko.faq.items.length)
    expect(CONTENT.ko.faq.items.length).toBeGreaterThanOrEqual(4)
    for (const lang of ['ko', 'en'] as const)
      for (const { question, answer } of CONTENT[lang].faq.items) {
        expect(question.trim()).not.toBe('')
        expect(answer.trim()).not.toBe('')
      }
  })

  it('이메일을 받지 않는다: 글 어디에도 이메일 입력 안내가 없다', () => {
    for (const lang of ['ko', 'en'] as const) expect(JSON.stringify(CONTENT[lang])).not.toMatch(/@|이메일|e-?mail/i)
  })

  it('내려받기는 아직 곧 나와요, macOS만', () => {
    expect(CONTENT.ko.hero.cta).toBe('곧 나와요')
    expect(CONTENT.ko.hero.platform).toBe('macOS')
    expect(CONTENT.en.hero.platform).toBe('macOS')
  })
})
