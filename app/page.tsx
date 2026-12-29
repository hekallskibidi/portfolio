import { Layers } from '@/components/Layers';
import { Header } from '@/components/Header';
import { HeroDone } from '@/components/HeroDone';
import { Preloader } from '@/components/Preloader';
import { ScrollBlur } from '@/components/ScrollBlur';
import { Stage } from '@/components/Stage';
import { About } from '@/components/About';
import { Work } from '@/components/Work';
import { Awards } from '@/components/Awards';
import { DevFest } from '@/components/DevFest';
import { Life } from '@/components/Life';
import { Contact } from '@/components/Contact';
import { projects } from '@/content/projects';
import { rules, skills } from '@/content/site';

export default function Page() {
  return (
    <Layers>
      <HeroDone count={rules.length - 1} />
      <Preloader />
      <Header />
      <ScrollBlur />
      <main>
        <Stage />
        <About />
        <Work />
        <section id="skills" className="skills" aria-labelledby="skills-title">
          <h2 id="skills-title">What I work with</h2>
          <div className="rows">
            {skills.map((s, i) => (
              <details key={s.name} name="skills" open={i === 0}>
                <summary><b>{s.name}</b> <span>{s.tools}</span></summary>
                <p>{s.text} <a href={`/work/${s.proof}`}>See {projects.find((p) => p.slug === s.proof)!.name.replace('This', 'this')}</a></p>
              </details>
            ))}
          </div>
        </section>
        <Awards />
        <DevFest />
        <Life />
      </main>
      <Contact />
    </Layers>
  );
}
