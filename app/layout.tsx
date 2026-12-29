import type { Metadata, Viewport } from 'next';
import { Anybody } from 'next/font/google';
import './globals.css';
import './work.css';
import './play.css';

const display = Anybody({ subsets: ['latin'], axes: ['wdth'], variable: '--font-display' });

export const metadata: Metadata = {
  metadataBase: process.env.URL ? new URL(process.env.URL) : undefined, // Netlify sets URL while it builds; the share image needs the full address
  robots: { index: false }, // trial address: remove this line when the site goes live for real
  title: 'Haikal Peto Cendekia, student developer open to internships',
  description: 'Student developer from SMKIT As-Syifa. I build robots, wearables, apps and web pages, and I am looking for an internship.',
};

// Dark browser defaults, so the page is already dark before any of its own CSS.
export const viewport: Viewport = { colorScheme: 'dark', themeColor: '#101010' };

// Runs before paint. If the device asks for less motion but the visitor opened a link with ?motion=on once, the motion rules in the stylesheets are switched over.
const boot = `(d=>{d.js='on';try{
if(new URLSearchParams(location.search).get('motion')==='on')localStorage.motion='on';
if(localStorage.motion==='on'&&matchMedia('(prefers-reduced-motion: reduce)').matches){d.motion='on';for(const s of document.styleSheets)for(const r of s.cssRules){const m=r.media;if(m&&m.mediaText.includes('prefers-reduced-motion'))m.mediaText=m.mediaText.includes('no-preference')?'all':'not all'}}
}catch{}})(document.documentElement.dataset)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={display.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        {children}
      </body>
    </html>
  );
}
