import { CONTENT, type Lang } from './content'
import { Hero } from './sections/Hero'

export function App({ lang }: { lang: Lang }) {
  const content = CONTENT[lang]
  return (
    <main>
      <Hero content={content} />
    </main>
  )
}
