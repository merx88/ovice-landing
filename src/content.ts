// 페이지 글. 한국어와 영어 둘 다 같은 모양으로 둔다.
import type { SkillRoomNames } from './story/skills'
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

/** 연락처(소유자가 준 것, 2026-12-17). 두 언어 같은 값. */
export const CONTACT = {
  instagram: { href: 'https://www.instagram.com/not_karrot_dev/', label: '@not_karrot_dev' },
  email: 'wjang07@gmail.com',
} as const

/** 장면 6: 자주 묻는 질문과 맨 아래. */
export interface FaqContent {
  title: string
  items: readonly { question: string; answer: string }[]
  /** 맨 아래 한 줄 소개. */
  footerLine: string
  backToTop: string
  /** 맨 아래 연락처 제목(Instagram, Gmail은 `CONTACT`). 새 창으로 열린다는 안내도. */
  contactTitle: string
  opensNewTab: string
  /** 키보드 사용자가 긴 이야기를 건너뛰는 링크. */
  skipStory: string
}

/** 다른 언어 페이지로 가는 링크: 이름은 그 언어로 적는다(그 말을 읽는 사람이 찾을 수 있게). */
export interface LangSwitch {
  label: string
  href: string
  hreflang: Lang
}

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
  /** 도구 회사 안(장면 4와 5 사이): 스킬마다 방이 있고 그 방 직원이 일한다. */
  skills: StoryText
  /** 스킬 방 이름. */
  skillRooms: SkillRoomNames
  /** 도구 회사 칩의 별 수 앞에 붙는 말(화면 읽기용). */
  githubStars: string
  /** 장면 5: 모여서 도시가 된다. 마지막 부름(곧 나와요). */
  scene5: StoryText
  faq: FaqContent
  langSwitch: LangSwitch
  /** 일하는 캐릭터 머리 위 말풍선에 차례로 뜨는 말. */
  bubbles: readonly string[]
  /** 일어나 걸어갈 때 말풍선. */
  walkBubble: string
  /** 3D 화면을 말로 설명한 것(화면 읽기 프로그램용). */
  sceneLabel: string
  /** 이야기 중간에 스크롤이 멈추면 화면 아래에 뜨는 안내. */
  keepScrolling: string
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
    skills: {
      eyebrow: '도구 회사 안',
      title: '스킬마다\n방이 하나씩',
      description: '유명한 도구 회사 세 곳을 들여다봐요.\n일이 오면 그 방 직원이 맡아요.',
    },
    skillRooms: {
      superpowers: { ask: '질문·계획방', run: '실행방', check: '검사·고치기방' },
      anthropic: { craft: '문서방', ship: '발표·표방', admin: '스킬 공방' },
      uiux: { design: '디자인방', craft: '브랜드실', ship: '발표·배너실' },
    },
    githubStars: 'GitHub 별',
    scene5: {
      eyebrow: '내 Claude Code의 작은 도시',
      title: '모이면\n도시가 돼요',
      description: '일할수록 자라는 내 도시를\nmacOS에서 곧 만나요.',
    },
    faq: {
      title: '자주 묻는 질문',
      items: [
        {
          question: 'ovice가 뭐예요?',
          answer:
            '내가 쓰는 Claude Code가 하는 일을 작은 3D 도시로 보여 주는 앱이에요. 대화는 Claude 건물의 직원, 깔아 둔 도구는 회사, 프로젝트는 공사장, 사용량은 발전소 연기로 보여요.',
        },
        {
          question: 'Claude를 따로 돌리나요? ovice에서 말을 거나요?',
          answer: '아니요. 평소 쓰는 Claude Code(터미널이든 데스크톱 앱이든)를 그대로 써요. ovice는 지켜보기만 하고, 말은 Claude Code에서 보내요.',
        },
        {
          question: '내 코드나 프로젝트 폴더를 건드리나요?',
          answer: '아니요. 대화 기록과 git 기록은 읽기만 하고, 프로젝트 폴더에는 아무것도 쓰지 않아요. 화면은 내 컴퓨터 안에서 그려요.',
        },
        {
          question: '쓰던 Claude Code 설정이 바뀌나요?',
          answer:
            '연결할 때 Claude Code 설정에 알림(훅)을 더하고 상태줄을 감싸요. 원래 상태줄은 전과 똑같이 보이고, 연결을 빼면 원래대로 돌아가요. 바꾸기 전 설정 파일도 옆에 남겨 둬요.',
        },
        {
          question: '사용량은 어떻게 알아요?',
          answer: 'Claude Code가 알려 주는 5시간·주간 사용 한도를 발전소에서 보여 줘요. 숫자를 못 받으면 내 컴퓨터의 대화 기록으로 어림하고, 그때는 "추정"이라고 적어요.',
        },
        {
          question: '어디서 쓸 수 있고, 언제 나와요?',
          answer: '처음엔 macOS만 지원해요. 지금 마무리하는 중이라 곧 나와요.',
        },
      ],
      footerLine: '내 Claude Code의 작은 도시',
      backToTop: '맨 위로',
      contactTitle: '연락하기',
      opensNewTab: '새 창에서 열려요',
      skipStory: '이야기 건너뛰고 자주 묻는 질문으로',
    },
    langSwitch: { label: 'English', href: '/en/', hreflang: 'en' },
    bubbles: ['로그인 오류 고치는 중', '테스트 돌려 보는 중', '거의 다 됐어요'],
    walkBubble: '잠깐 밖에 다녀올게요',
    keepScrolling: '계속 내려 보세요',
    sceneLabel: 'Claude 건물. 은색 후드티 캐릭터가 직원층 책상에서 일하다가 일어나 리프트를 타고 1층 대표실로 내려와요. 카메라가 물러나면 직원층·대표실·지하 기억 창고가 쌓인 건물이 보이고, 겉벽이 올라와 건물이 된 뒤 옆에 도구 회사·공사장·발전소가 보이고, 둘레에 건물들이 솟아나 도시가 돼요.',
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
    skills: {
      eyebrow: 'Inside a tool company',
      title: 'A room\nfor every skill',
      description: 'Peek inside three well-known tool companies.\nEach room’s teammate takes the work.',
    },
    skillRooms: {
      superpowers: { ask: 'Ask & plan room', run: 'Run room', check: 'Test & fix room' },
      anthropic: { craft: 'Docs room', ship: 'Slides & sheets room', admin: 'Skill workshop' },
      uiux: { design: 'Design room', craft: 'Brand room', ship: 'Slides & banners room' },
    },
    githubStars: 'GitHub stars',
    scene5: {
      eyebrow: 'Your Claude Code, as a tiny city',
      title: 'Together,\nthey make a city',
      description: 'Watch your city grow as you work.\nComing soon for macOS.',
    },
    faq: {
      title: 'Questions',
      items: [
        {
          question: 'What is ovice?',
          answer:
            'An app that shows what your Claude Code is doing as a tiny 3D city. Each chat is a teammate in the Claude building, each tool you install is a company, each project is a building site, and your usage is the power plant’s smoke.',
        },
        {
          question: 'Does it run Claude itself? Do I chat in ovice?',
          answer: 'No. You keep using Claude Code as usual, in the terminal or the desktop app. ovice only watches; you talk to Claude Code.',
        },
        {
          question: 'Does it touch my code or project folders?',
          answer: 'No. It only reads your chat logs and git history, and never writes to your project folders. Everything is drawn on your own computer.',
        },
        {
          question: 'Does it change my Claude Code settings?',
          answer:
            'When you connect it, it adds hooks to your Claude Code settings and wraps your status line. Your status line looks exactly the same, and disconnecting puts everything back. It also keeps a copy of your settings from before.',
        },
        {
          question: 'How does it know my usage?',
          answer: 'The power plant shows the 5-hour and weekly limits Claude Code reports. When those numbers aren’t available, it estimates from the chat logs on your computer and marks it as an estimate.',
        },
        {
          question: 'Where can I use it, and when?',
          answer: 'macOS first. We’re finishing it up, and it’s coming soon.',
        },
      ],
      footerLine: 'Your Claude Code, as a tiny city',
      backToTop: 'Back to top',
      contactTitle: 'Contact',
      opensNewTab: 'opens in a new tab',
      skipStory: 'Skip the story, go to questions',
    },
    langSwitch: { label: '한국어', href: '/', hreflang: 'ko' },
    bubbles: ['Fixing the login bug', 'Running the tests', 'Almost done'],
    walkBubble: 'Stepping out for a bit',
    keepScrolling: 'Keep scrolling',
    sceneLabel: 'The Claude building. A character in a silver hoodie gets up from a desk on the staff floor and rides the lift down to the owner’s office. As the camera pulls back, the staff floor, the office and the memory store below are seen stacked as one building; its walls rise, and beside it stand a tool company, a building site and a power plant, and more buildings rise around them into a city.',
  },
}
