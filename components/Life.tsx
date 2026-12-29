import { abroad, education, languages, roles, training, volunteering } from '@/content/life';

const Pairs = ({ title, items }: { title: string; items: { place: string; text: string; year?: string }[] }) => (
  <div className="pairs">
    <h3>{title}</h3>
    <dl>{items.map((i) => <div key={i.place} className="rise"><dt>{i.place}</dt><dd>{i.text}{i.year && `, ${i.year}`}</dd></div>)}</dl>
  </div>
);

/** Courses, leadership, volunteering, abroad, schools and languages. */
export function Life() {
  return (
    <>
      <section id="training" className="training" aria-labelledby="training-title">
        <h2 id="training-title">Courses and competitions</h2>
        <ul>
          {training.map((t) => (
            <li key={t.title} className="rise">
              <div><h3>{t.title}</h3><p className="where">{t.place}</p>{t.text && <p>{t.text}</p>}</div>
              {t.paper && (
                <a href={t.paper.href} target="_blank" rel="noreferrer">
                  <span>See the {t.paper.name} certificate</span>
                  <img src={`/certificates/${t.paper.src}.webp`} width={1600} height={1132} fetchPriority="low" alt="" style={{ width: 280, height: 'auto' }} />
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section id="life" className="lead" aria-labelledby="lead-title">
        <h2 id="lead-title">I also run things</h2>
        {roles.map((g) => (
          <div key={g.years} className="term">
            <h3>{g.years}</h3>
            <ul>{g.items.map((r) => <li key={r.role + r.place} className="rise"><strong>{r.role}</strong> <span>{r.place}</span></li>)}</ul>
          </div>
        ))}
      </section>
      <section className="give" aria-labelledby="give-title">
        <h2 id="give-title">Volunteering</h2>
        <ul>
          {volunteering.map((v) => (
            <li key={v.title} className="rise"><h3>{v.title}</h3><p>{v.text}</p><p className="where">{v.place}</p></li>
          ))}
        </ul>
      </section>
      <section className="rest" aria-label="Abroad, schools and languages">
        <Pairs title="Abroad" items={abroad} />
        <Pairs title="Schools" items={education} />
        <Pairs title="Languages" items={languages} />
      </section>
    </>
  );
}
