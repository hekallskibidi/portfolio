import type { Metadata } from 'next';
import { site } from '@/content/site';
import { Layers } from '@/components/Layers';
import { Header } from '@/components/Header';
import { Contact } from '@/components/Contact';
import { Lab } from '@/components/Lab';
import { HeroDone } from '@/components/HeroDone';

export const metadata: Metadata = {
  title: 'Lab, Haikal Peto Cendekia',
  description: 'The effects on this site, taken out and given controls.',
  alternates: { canonical: `${site.url}/lab` },
};

export default function Page() {
  return (
    <Layers>
      <HeroDone />
      <Header home={false} current="" />
      <main><Lab /></main>
      <Contact />
    </Layers>
  );
}
