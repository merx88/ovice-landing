// 페이지 글. 한국어와 영어 둘 다 같은 모양으로 둔다.
export type Lang = 'ko' | 'en'

export interface StoryText {
  eyebrow: string
  title: string
  description: string
}

export interface Content {
  hero: StoryText & {
    cta: string
    platform: string
    scrollHint: string
  }
  /** 장면 2: 일어나 리프트로 가는 동안, 층 전체가 보일 때. */
  scene2: StoryText
  /** 일하는 캐릭터 머리 위 말풍선에 차례로 뜨는 말. */
  bubbles: readonly string[]
  /** 일어나 걸어갈 때 말풍선. */
  walkBubble: string
  /** 3D 화면을 말로 설명한 것(화면 읽기 프로그램용). */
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
    scene2: {
      eyebrow: 'Claude 건물 · 직원층',
      title: '대화 하나에\n직원 한 명',
      description: 'Claude Code와 대화를 하나 열 때마다\n직원이 한 명 책상에 앉아 그 일을 해요.',
    },
    bubbles: ['로그인 오류 고치는 중', '테스트 돌려 보는 중', '거의 다 됐어요'],
    walkBubble: '잠깐 밖에 다녀올게요',
    sceneLabel: 'Claude 건물 직원층. 하얀 후드티 캐릭터가 책상에서 일하다가 일어나 리프트로 걸어가고, 다른 직원들은 각자 책상에서 일해요.',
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
    scene2: {
      eyebrow: 'Claude building · staff floor',
      title: 'One chat,\none teammate',
      description: 'Every chat you open with Claude Code\nputs a teammate at a desk to do the work.',
    },
    bubbles: ['Fixing the login bug', 'Running the tests', 'Almost done'],
    walkBubble: 'Stepping out for a bit',
    sceneLabel: 'The staff floor of the Claude building. A character in a white hoodie gets up from a desk and walks to the lift while the others keep working.',
  },
}
