'use client';
import { useEffect, useRef, useState } from 'react';
import { shows, type Show } from '@/content/projects';

// Screens, words and states follow the public Flutter code (lib/app/modules).
const OFFLINE = 'Koneksi internet bermasalah. Periksa jaringanmu, lalu coba lagi.';
const STATUS = ['Mau ditonton', 'Sedang ditonton', 'Selesai'];
const genres = ['Semua', ...[...new Set(shows.flatMap((s) => s.genres))].sort()];
const stars = (s: Show) => `★ ${s.rating.toFixed(1)}`;

function Poster({ show }: { show: Show }) {
  return <span className={`poster p${shows.indexOf(show) % 4}`} aria-hidden="true">{show.name}</span>;
}
function Problem({ retry }: { retry: () => void }) {
  return <div className="ph-state"><p>{OFFLINE}</p><button type="button" className="ph-main" onClick={retry}>Coba lagi</button></div>;
}

export default function Phone() {
  const [tab, setTab] = useState<'home' | 'list'>('home');
  const [open, setOpen] = useState<Show | null>(null);
  const [openFailed, setOpenFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Show[] | 'busy' | 'failed'>([]);
  const [genre, setGenre] = useState('Semua');
  const [saved, setSaved] = useState<Record<number, string>>({});
  const [filter, setFilter] = useState('Semua');
  const [online, setOnline] = useState(true);
  const [log, setLog] = useState<{ n: number; text: string }[]>([{ n: 0, text: 'Catalogue loaded from TVmaze.' }]);
  const seq = useRef(0);
  const wire = useRef(online);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const body = useRef<HTMLDivElement>(null);
  wire.current = online;

  const say = (text: string) => setLog((l) => [{ n: l[0].n + 1, text }, ...l].slice(0, 6));
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { body.current!.scrollTop = 0; }, [tab, open]);

  const search = (text: string, delay = 400) => {
    const q = text.trim();
    const mine = ++seq.current;
    if (timer.current) say(`Request ${mine - 1} cancelled, the text changed.`);
    clearTimeout(timer.current);
    timer.current = undefined;
    setQuery(text);
    if (!q) { setFound([]); return; }
    setFound('busy');
    timer.current = setTimeout(() => {
      say(`Quiet for 400 ms. Request ${mine} asks for “${q}”.`);
      timer.current = setTimeout(() => {
        timer.current = undefined;
        if (mine !== seq.current) return;
        if (!wire.current) { setFound('failed'); say('No connection. The app says so and offers a retry.'); return; }
        const hits = shows.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()));
        setFound(hits);
        say(`Request ${mine} is still the newest, so its ${hits.length} result${hits.length === 1 ? '' : 's'} may show.`);
      }, 350);
    }, delay);
  };
  const detail = (s: Show) => {
    setOpen(s);
    setOpenFailed(!online);
    say(online ? `Detail loaded for ${s.name}.` : 'No connection. The app says so and offers a retry.');
  };
  const save = (s: Show) => {
    if (saved[s.id]) return;
    setSaved({ ...saved, [s.id]: STATUS[0] });
    say(`${s.name} written to the watchlist of the signed-in user.`);
  };
  const go = (t: 'home' | 'list') => { setTab(t); setOpen(null); };

  const searching = query.trim() !== '';
  const source = searching ? found : shows;
  const items = Array.isArray(source) ? source.filter((s) => genre === 'Semua' || s.genres.includes(genre)) : [];
  const mineAll = shows.filter((s) => saved[s.id]);
  const mine = mineAll.filter((s) => filter === 'Semua' || saved[s.id] === filter);
  const clear = () => { search(''); setGenre('Semua'); };
  const card = (s: Show) => (
    <button key={s.id} type="button" className="ph-card" onClick={() => detail(s)}>
      <Poster show={s} /><b>{s.name}</b><small>{stars(s)}</small>
    </button>
  );

  return (
    <div className="phone-toy">
      <div className="phone" lang="id" role="group" aria-label="Nonton Yuk">
        <div className="ph-body" ref={body}>
          {open ? (
            <>
              <button type="button" className="ph-back" onClick={() => setOpen(null)}>‹ Kembali</button>
              {openFailed ? <Problem retry={() => detail(open)} /> : (
                <>
                  <div className="ph-hero">
                    <Poster show={open} />
                    <div>
                      <h3>{open.name}</h3>
                      <p>{open.year} - {open.genres.slice(0, 2).join(', ')}</p>
                      <p className="ph-lime">{stars(open)}</p>
                      <p>Jaringan: {open.network}</p>
                      <p>{open.runtime} menit / episode</p>
                    </div>
                  </div>
                  <h4>Sinopsis</h4>
                  <p lang="en">{open.about}</p>
                  <button type="button" className="ph-main" onClick={() => save(open)}>{saved[open.id] ? 'Tersimpan' : '+ Tambahkan ke Watchlist'}</button>
                  <h4>Info</h4>
                  <dl>
                    <div><dt>Status</dt><dd lang="en">{open.status}</dd></div>
                    <div><dt>Genre</dt><dd lang="en">{open.genres.join(', ')}</dd></div>
                    <div><dt>ID TVmaze</dt><dd>{open.id}</dd></div>
                  </dl>
                </>
              )}
            </>
          ) : tab === 'home' ? (
            <>
              <p className="ph-logo">Nonton<span>Yuk</span></p>
              <h3 className="ph-big">Temukan cerita berikutnya.</h3>
              {!searching && (
                <div className="ph-feature">
                  <Poster show={shows[0]} />
                  <div>
                    <small>Pilihan editor</small>
                    <b>{shows[0].name}</b>
                    <small>{shows[0].genres.slice(0, 2).join(', ')} - {shows[0].year}</small>
                    <small className="ph-lime">{stars(shows[0])}</small>
                    <button type="button" className="ph-main" onClick={() => detail(shows[0])}>Lihat Detail</button>
                  </div>
                </div>
              )}
              <input type="search" value={query} onChange={(e) => search(e.target.value)} placeholder="Cari judul serial..." aria-label="Cari judul serial" />
              <div className="ph-chips">
                {genres.map((g) => <button key={g} type="button" aria-pressed={genre === g} onClick={() => setGenre(g)}>{g}</button>)}
              </div>
              {source === 'busy' ? <div className="ph-grid">{[0, 1, 2].map((i) => <span key={i} className="poster wait" />)}</div>
                : source === 'failed' ? <Problem retry={() => search(query, 0)} />
                : items.length ? (
                  <>
                    <p className="ph-row"><b>{searching ? 'Hasil pencarian' : 'Jelajahi serial'}</b><small>{items.length} serial</small></p>
                    <div className="ph-grid">{items.map(card)}</div>
                  </>
                ) : (
                  <div className="ph-state">
                    <b>{searching ? `Tidak ada hasil untuk "${query}"` : 'Belum ada serial'}</b>
                    <p>Coba kata kunci lain atau hapus filter.</p>
                    <button type="button" className="ph-main" onClick={clear}>Hapus filter</button>
                  </div>
                )}
              <a className="ph-credit" href="https://www.tvmaze.com/">Data serial oleh TVmaze (CC BY-SA)</a>
            </>
          ) : (
            <>
              <h3>Watchlist</h3>
              <div className="ph-stats">
                <p><b>{mineAll.length}</b>Total</p>
                <p><b>{mineAll.filter((s) => saved[s.id] === STATUS[1]).length}</b>Sedang ditonton</p>
                <p><b>{mineAll.filter((s) => saved[s.id] === STATUS[2]).length}</b>Selesai</p>
              </div>
              <div className="ph-chips">
                {['Semua', ...STATUS].map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
              </div>
              {mine.length ? mine.map((s) => (
                <div key={s.id} className="ph-item">
                  <Poster show={s} />
                  <div>
                    <b>{s.name}</b>
                    <small>{s.genres.slice(0, 2).join(', ')} - {s.year}</small>
                    <select value={saved[s.id]} aria-label={`Status ${s.name}`} onChange={(e) => { setSaved({ ...saved, [s.id]: e.target.value }); say(`Status of ${s.name} updated.`); }}>
                      {STATUS.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </div>
                  <button type="button" className="ph-del" aria-label={`Hapus ${s.name}`} onClick={() => { const { [s.id]: _, ...rest } = saved; setSaved(rest); say(`${s.name} removed from the watchlist.`); }}>Hapus</button>
                </div>
              )) : (
                <div className="ph-state">
                  <b>Watchlist masih kosong</b>
                  <p>Simpan serial dari Home untuk mulai melacak.</p>
                  <button type="button" className="ph-main" onClick={() => go('home')}>Jelajahi serial</button>
                </div>
              )}
            </>
          )}
        </div>
        <div className="ph-tabs">
          <button type="button" aria-pressed={tab === 'home'} onClick={() => go('home')}>Home</button>
          <button type="button" aria-pressed={tab === 'list'} onClick={() => go('list')}>Watchlist</button>
        </div>
      </div>

      <div className="behind">
        <h3>What the app is doing</h3>
        <p>Type quickly in the search box, or cut the connection and open something.</p>
        <button type="button" className="cut" aria-pressed={!online} onClick={() => { setOnline(!online); say(online ? 'Connection cut.' : 'Connection is back.'); }}>
          {online ? 'Cut the connection' : 'Reconnect'}
        </button>
        <ol>{log.map((l) => <li key={l.n}>{l.text}</li>)}</ol>
      </div>
    </div>
  );
}
