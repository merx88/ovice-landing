// 페이지 글. 한국어와 영어 둘 다 같은 모양으로 둔다.
export type Lang = 'ko' | 'en'

export interface StoryText {
  eyebrow: string
  title: string
  description: string
}

/** 장면 3 층 이름표. */
export interface FloorNames {
  staff: string
  chief: string
  memory: string
}

/** 장면 4 건물 이름표: 이름과 하는 일 한 줄. */
export type BuildingNames = Record<'claude' | 'company' | 'site' | 'plant', { name: string; role: string }>

export interface Content {
  hero: StoryText & {
    cta: string
    platform: string
    scrollHint: string
  }
  /** 장면 2: 일어나 리프트로 가는 동안, 층 전체가 보일 때. */
  scene2: StoryText
  /** 장면 3: 1층으로 내려와 밖에서 보니, 방금 있던 곳이 큰 건물의 한 층이었다. */
  scene3: StoryText
  floorNames: FloorNames
  /** 장면 4: 건물 네 채와 각자 하는 일. */
  scene4: StoryText
  buildingNames: BuildingNames
  /** 장면 5: 모여서 도시가 된다. 마지막 부름(곧 나와요). */
  scene5: StoryText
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
    scene3: {
      eyebrow: 'Claude 건물',
      title: '알고 보니\n큰 건물',
      description: '직원층 아래엔 내 자리인 대표실,\n지하엔 직원들의 기억 창고가 있어요.',
    },
    floorNames: { staff: '2F 직원층', chief: '1F 대표실', memory: 'B1 기억 창고' },
    scene4: {
      eyebrow: '건물 네 채',
      title: '건물마다\n하는 일이 달라요',
      description: '공사장은 일할수록 층이 올라가고,\n발전소는 많이 쓸수록 연기가 짙어져요.',
    },
    buildingNames: {
      claude: { name: 'Claude 건물', role: '대화마다 직원 한 명' },
      company: { name: '도구 회사', role: '깔아 둔 도구마다 하나' },
      site: { name: '공사장', role: '프로젝트마다 하나' },
      plant: { name: '발전소', role: '쓴 만큼 연기가 나요' },
    },
    scene5: {
      eyebrow: '내 Claude Code의 작은 도시',
      title: '모이면\n도시가 돼요',
      description: '일할수록 자라는 내 도시를\nmacOS에서 곧 만나요.',
    },
    bubbles: ['로그인 오류 고치는 중', '테스트 돌려 보는 중', '거의 다 됐어요'],
    walkBubble: '잠깐 밖에 다녀올게요',
    sceneLabel: 'Claude 건물. 하얀 후드티 캐릭터가 직원층 책상에서 일하다가 일어나 리프트를 타고 1층 대표실로 내려와요. 카메라가 물러나면 직원층·대표실·지하 기억 창고가 쌓인 건물이 보이고, 겉벽이 올라와 건물이 된 뒤 옆에 도구 회사·공사장·발전소가 보이고, 둘레에 건물들이 솟아나 도시가 돼요.',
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
    scene3: {
      eyebrow: 'The Claude building',
      title: 'Turns out,\nit’s a building',
      description: 'Below the staff floor is your office,\nand underground, your team’s memory.',
    },
    floorNames: { staff: '2F Staff', chief: '1F Your office', memory: 'B1 Memory' },
    scene4: {
      eyebrow: 'Four buildings',
      title: 'Every building\nhas a job',
      description: 'Sites grow taller as you work,\nand the plant smokes more the more you use.',
    },
    buildingNames: {
      claude: { name: 'Claude building', role: 'One teammate per chat' },
      company: { name: 'Tool company', role: 'One per tool you install' },
      site: { name: 'Building site', role: 'One per project' },
      plant: { name: 'Power plant', role: 'Smoke shows your usage' },
    },
    scene5: {
      eyebrow: 'Your Claude Code, as a tiny city',
      title: 'Together,\nthey make a city',
      description: 'Watch your city grow as you work.\nComing soon for macOS.',
    },
    bubbles: ['Fixing the login bug', 'Running the tests', 'Almost done'],
    walkBubble: 'Stepping out for a bit',
    sceneLabel: 'The Claude building. A character in a white hoodie gets up from a desk on the staff floor and rides the lift down to the owner’s office. As the camera pulls back, the staff floor, the office and the memory store below are seen stacked as one building; its walls rise, and beside it stand a tool company, a building site and a power plant, and more buildings rise around them into a city.',
  },
}
