import InfoLayout from './InfoLayout';

export interface LegalSection {
  id: string;
  title: string;
  content: string;
}

/** Dokumen legal: semua bagian tampil sekaligus dengan daftar isi berjangkar (mis. /terms#organizer). */
export default function LegalDocument({ eyebrow, title, updated, intro, sections }: {
  eyebrow: string;
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <InfoLayout eyebrow={eyebrow} title={title} intro={<><p>{intro}</p><p className="mt-3 font-mono text-xs text-mute">Diperbarui {updated}</p></>}>
      <div className="grid gap-12 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav data-reveal aria-label="Daftar isi" className="lg:sticky lg:top-8 lg:self-start">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-mute">Daftar isi</p>
          <ol className="mt-4 space-y-1 text-sm">
            {sections.map((section, i) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="flex gap-3 rounded-md px-2 py-1.5 text-mute transition-colors hover:bg-onyx hover:text-white">
                  <span className="font-mono tabular-nums text-tangerine">{String(i + 1).padStart(2, '0')}</span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-3xl divide-y divide-line">
          {sections.map((section, i) => (
            <section key={section.id} id={section.id} data-reveal aria-labelledby={`${section.id}-judul`} className="scroll-mt-8 py-8 first:pt-0">
              <h2 id={`${section.id}-judul`} className="flex items-baseline gap-4 font-display text-2xl font-extrabold">
                <span className="font-mono text-sm tabular-nums text-tangerine">{String(i + 1).padStart(2, '0')}</span>
                {section.title}
              </h2>
              <div className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-mute">{section.content}</div>
            </section>
          ))}
        </div>
      </div>
    </InfoLayout>
  );
}
