// 한국어(/)와 영어(/en/) 페이지 틀: 언어 표시, 서로 가리키는 링크(hreflang), 공유 미리보기 글.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const page = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
const ko = page('index.html')
const en = page('en/index.html')

describe('페이지 틀', () => {
  it('한국어 페이지는 lang=ko, 영어 페이지는 lang=en', () => {
    expect(ko).toMatch(/<html lang="ko">/)
    expect(en).toMatch(/<html lang="en">/)
  })

  it('두 페이지가 서로를 다른 언어판으로 알린다', () => {
    for (const html of [ko, en]) {
      expect(html).toContain('<link rel="alternate" hreflang="ko" href="https://ovice.vercel.app/" />')
      expect(html).toContain('<link rel="alternate" hreflang="en" href="https://ovice.vercel.app/en/" />')
    }
  })

  it('공유 미리보기 제목·설명이 각 언어로 있다', () => {
    expect(ko).toMatch(/<meta property="og:title" content="ovice[^"]*작은/)
    expect(en).toMatch(/<meta property="og:title" content="ovice[^"]*tiny/i)
    for (const html of [ko, en]) expect(html).toMatch(/<meta property="og:description" content="[^"]+"/)
  })

  it('두 페이지 모두 같은 앱 코드와 아이콘을 쓴다', () => {
    for (const html of [ko, en]) {
      expect(html).toContain('<script type="module" src="/src/main.tsx"></script>')
      expect(html).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml" />')
    }
  })
})
