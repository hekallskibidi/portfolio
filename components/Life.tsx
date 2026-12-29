import { roles } from '@/content/life';
import { Give } from './Give';
import { Globe } from './Globe';
import { Haze } from './Haze';
import { Rest } from './Rest';
import { Satin } from './Satin';
import { Training } from './Training';

/** Courses, leadership, volunteering, abroad, schools and languages. */
export function Life() {
  return (
    <>
      <Training />
      <section id="life" className="lead" aria-labelledby="lead-title">
        <Satin />
        <h2 id="lead-title">I also run things</h2>
        {roles.map((g) => (
          <div key={g.years} className="term">
            <h3>{g.years}</h3>
            <ul>{g.items.map((r) => <li key={r.role + r.place}><strong>{r.role}</strong> <span>{r.place}</span></li>)}</ul>
          </div>
        ))}
      </section>
      <Haze to="#400016" />
      <Give />
      <Globe />
      <Rest />
    </>
  );
}
