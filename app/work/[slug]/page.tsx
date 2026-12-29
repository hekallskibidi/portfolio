import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Layers } from '@/components/Layers';
import { Header } from '@/components/Header';
import { HeroDone } from '@/components/HeroDone';
import { Contact } from '@/components/Contact';
import { Art } from '@/components/Art';
import { Clip } from '@/components/Clip';
import { Toy } from '@/components/toys/Toy';
import { projects } from '@/content/projects';
import { base, site } from '@/content/site';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  return { title: `${p?.name}, a project by Haikal Peto Cendekia`, description: p?.line, alternates: { canonical: `${site.url}/work/${slug}` } };
}

export default async function Case({ params }: Props) {
  const { slug } = await params;
  const i = projects.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const p = projects[i], next = projects[(i + 1) % projects.length];

  return (
    <Layers>
      <HeroDone />
      <Header home={false} />
      <main className={`case ${p.slug}`}>
        <section className="case-top" style={{ viewTransitionName: p.slug, '--len': p.name.length } as CSSProperties}>
          <h1>{p.name}</h1>
          <p className="lead">{p.lead}</p>
          <Art slug={p.slug} />
          <dl>
            {p.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            {p.repo && <div><dt>Code</dt><dd><a href={p.repo}>On GitHub</a></dd></div>}
          </dl>
        </section>

        {p.clip && (
          <section className="clip-section" aria-labelledby="clip-title">
            <h2 id="clip-title">{p.clip.title}</h2>
            <p className="toy-note">{p.clip.note}</p>
            <Clip src={base + p.clip.src} poster={base + p.clip.poster} width={p.clip.width} height={p.clip.height} label="The TRASHION robot on a pond, driving to a plastic cup" />
          </section>
        )}

        {p.toy && (
          <section className="toy-section" aria-labelledby="toy-title">
            <h2 id="toy-title">{p.toy.title}</h2>
            <p className="toy-note">{p.toy.note}</p>
            <Toy slug={p.slug} />
          </section>
        )}

        <section className="story" aria-label="The story">
          {p.story.map((c) => (
            <article key={c.title} className="rise">
              <h2>{c.title}</h2>
              <p>{c.text}</p>
            </article>
          ))}
        </section>

        <section className={`next ${next.slug}`}>
          <p>Next project</p>
          <h2><a href={`${base}/work/${next.slug}`}>{next.name}</a></h2>
        </section>
      </main>
      <Contact />
    </Layers>
  );
}
