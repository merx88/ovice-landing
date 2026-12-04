// 페이지 글. 한국어와 영어 둘 다 같은 모양으로 둔다.
export type Lang = 'ko' | 'en'

export interface Content {
  hero: {
    eyebrow: string
    title: string
    description: string
    cta: string
    platform: string
    scrollHint: string
  }
  /** 일하는 캐릭터 머리 위 말풍선에 차례로 뜨는 말. */
  bubbles: readonly string[]
  sceneLabel: string
}

export const CONTENT: Record<Lang, Content> = {
  ko: {
    hero: {
      eyebrow: 'Claude Code를 위한 작은 사무실',
      title: 'ovice',
      description: '내 Claude Code가 일하는 모습을\n작은 사무실에서 지켜보세요.',
      cta: '곧 나와요',
      platform: 'macOS',
      scrollHint: '내려서 사무실 밖으로',
    },
    bubbles: ['로그인 오류 고치는 중', '테스트 돌려 보는 중', '거의 다 됐어요'],
    sceneLabel: '하얀 후드티를 입은 캐릭터가 책상에 앉아 컴퓨터로 일하고 있어요.',
  },
  en: {
    hero: {
      eyebrow: 'A tiny office for Claude Code',
      title: 'ovice',
      description: 'Watch your Claude Code at work\nin a tiny office.',
      cta: 'Coming soon',
      platform: 'macOS',
      scrollHint: 'Scroll to step outside',
    },
    bubbles: ['Fixing the login bug', 'Running the tests', 'Almost done'],
    sceneLabel: 'A character in a white hoodie works at a computer on a desk.',
  },
}
