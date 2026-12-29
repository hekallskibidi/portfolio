import { rules } from '@/content/site';

/** Applies the hero rules before the first paint. The home page leaves the last one to scrolling; pages without the hero take them all. */
export function HeroDone({ count = rules.length }: { count?: number }) {
  return <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add(${rules.slice(0, count).map((_, n) => `'r${n + 1}'`)})` }} />;
}
