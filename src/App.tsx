import { CONTENT, type Lang } from './content'
import { Story } from './sections/Story'

export function App({ lang }: { lang: Lang }) {
  const content = CONTENT[lang]
  return (
    <main>
      <Story content={content} />
    </main>
  )
}
