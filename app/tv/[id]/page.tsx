import MediaDetail, { detailMetadata } from '../../media-detail';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) { return detailMetadata('tv', (await params).id); }

export default async function SeriesPage({ params }: Props) {
  return <MediaDetail type="tv" id={(await params).id} />;
}
