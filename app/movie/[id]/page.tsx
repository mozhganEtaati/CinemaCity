import MediaDetail, { detailMetadata } from '../../media-detail';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) { return detailMetadata('movie', (await params).id); }

export default async function MoviePage({ params }: Props) {
  return <MediaDetail type="movie" id={(await params).id} />;
}
