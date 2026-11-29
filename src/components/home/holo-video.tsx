// Hologramme vidéo de la section Origin : démonstration SPP de 60s. Place-holder
// "in preparation" tant que siteConfig.sppVideoId n'est pas renseigné — ne jamais
// construire de fausse démo à la place (cf. README de la maquette).
export function HoloVideo({
  videoId,
  title,
  subtitle,
  caption,
  placeholder,
}: {
  videoId: string;
  title: string;
  subtitle: string;
  caption: string;
  placeholder: string;
}) {
  return (
    <figure className="relative mx-auto w-full max-w-[320px]" aria-label={caption}>
      <div className="aspect-[9/16] w-full overflow-hidden rounded-2xl border border-white/15 bg-navy-2/80 shadow-[0_0_60px_rgba(99,137,217,0.25)]">
        {videoId ? (
          <iframe
            className="h-full w-full"
            src={`https://www.youtube.com/embed/${videoId}`}
            title={caption}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center text-white/80">
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M10 8.5v7l5.5-3.5z" fill="currentColor" />
            </svg>
            <strong className="font-display text-sm">{title}</strong>
            <span className="text-xs text-white/60">{subtitle}</span>
            <em className="text-[11px] text-white/40 not-italic">{placeholder}</em>
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-center text-xs text-white/50">{caption}</figcaption>
    </figure>
  );
}
