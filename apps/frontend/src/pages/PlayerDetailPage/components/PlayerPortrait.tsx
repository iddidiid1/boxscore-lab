import { useAppearanceImage } from "../../../features/players";

type PlayerPortraitProps = { slug: string; name: string; id?: number; reload: () => void };

export function PlayerPortrait({ slug, name, id, reload }: PlayerPortraitProps) {
  const { url, failed } = useAppearanceImage(slug, "portrait", id, reload);
  if (!id || failed) return null;
  return (
    <div className="player-portrait" aria-busy={!url}>
      {url && <img src={url} alt={`Portrait of ${name}`} />}
    </div>
  );
}
