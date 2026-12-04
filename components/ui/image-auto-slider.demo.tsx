import { ImageAutoSlider } from './image-auto-slider';

const images = [
  '0b/0b2eee3635f20ec932fa27ae8db24eb760045aee6dd53c6cd05b01799761b6fb.jpg',
  'a0/a0e1a6affa10f9d1304e1ec7a0a074efa2e5befddbe5f55ec1674ca4606a7272.jpg',
  'c5/c50a953b2534eeb024de5eb84901abda556e6a8faa74bb6c13983557f14f02e2.jpg',
  '2c/2c3bda48c0009be1f143cfed1b28a012de388bcd39d662df550ec1d28966b864.jpg',
  'df/df5b37ca7d83d93ddbece6430932d006f89d70704f4cf14c91bc724b9653ec9f.jpg',
  'fe/fe0e5e4058e6fc722507077aa70c1e0fd48ee254ab0bae5512902dc6729ff155.jpg',
  '6f/6ff6818c9f0e9b6b28eb7f16f650538626b00cf3b10c36eac6840d280c799636.jpg',
  '97/971ee8523c7efc71ed5323f0b7c386b7b09dde6af9bae9bedd7288ca7a787b40.jpg',
];

const persian = new Intl.NumberFormat('fa');

function galleryCards() {
  return images.map((image, index) => (
    <li key={image}>
      <img src={`https://cdn.21st.dev/assets/mirror/${image}`} alt={`تصویر ${persian.format(index + 1)}`}
        className="block aspect-square w-full rounded-xl object-cover" loading="lazy" />
    </li>
  ));
}

export function DemoOne() {
  return <ImageAutoSlider id="image-auto-slider-demo" title="گالری تصاویر" copies={galleryCards()}>{galleryCards()}</ImageAutoSlider>;
}
