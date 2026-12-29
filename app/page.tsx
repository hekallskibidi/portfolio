import type { Metadata } from 'next';
import { Layers } from '@/components/Layers';
import { Header } from '@/components/Header';
import { Gild } from '@/components/Gild';
import { Haze } from '@/components/Haze';
import { HeroDone } from '@/components/HeroDone';
import { Preloader } from '@/components/Preloader';
import { ScrollBlur } from '@/components/ScrollBlur';
import { Stage } from '@/components/Stage';
import { About } from '@/components/About';
import { Work } from '@/components/Work';
import { Awards } from '@/components/Awards';
import { DevFest } from '@/components/DevFest';
import { Life } from '@/components/Life';
import { Marquee } from '@/components/Marquee';
import { Tech } from '@/components/Tech';
import { Words } from '@/components/Words';
import { Contact } from '@/components/Contact';
import { projects } from '@/content/projects';
import { base, marquee, rules, site, skills } from '@/content/site';

export const metadata: Metadata = { alternates: { canonical: `${site.url}/` } };

// Who this is, for search engines and AI readers. The same facts as on the page.
const me = {
  '@context': 'https://schema.org', '@type': 'Person', name: site.name, jobTitle: 'Student developer', url: `${site.url}/`, image: `${site.url}/haikal-cut.webp`, email: site.email, sameAs: [site.github],
  affiliation: { '@type': 'HighSchool', name: 'SMKIT As-Syifa Boarding School' }, knowsAbout: skills.map((s) => `${s.name}: ${s.tools}`),
};

export default function Page() {
  return (
    <Layers>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(me).replace(/</g, '\\u003c') }} />
      <HeroDone count={rules.length - 1} />
      <Preloader />
      <Header />
      <ScrollBlur />
      <main>
        <Stage />
        <Haze to="#001d00" />
        <About />
        <Work />
        <Marquee rows={marquee} />
        <section id="skills" className="skills" aria-labelledby="skills-title">
          <h2 id="skills-title">What I work with</h2>
          <div className="rows">
            {skills.map((s, i) => (
              <details key={s.name} name="skills" open={i === 0}>
                <summary><b>{s.name}</b> <span>{s.tools}</span></summary>
                <p>{s.text} <a href={`${base}/work/${s.proof}`}>See {projects.find((p) => p.slug === s.proof)!.name.replace('This', 'this')}</a></p>
              </details>
            ))}
          </div>
          <Tech />
        </section>
        <Gild words={['I', 'compete.']} />
        <Awards />
        <Haze to="#5a0823" />
        <DevFest />
        <Life />
        <Words />
        <Haze to="#5a0823" />
      </main>
      <Contact />
    </Layers>
  );
}
