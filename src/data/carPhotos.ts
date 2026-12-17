import { Car } from '../types/convoy';
import hondaCityImg from '../assets/images/cream_honda_city_1797522052543.jpg';
import innovaCrystaImg from '../assets/images/cream_innova_crysta_1797522051102.jpg';
import innovaHycrossImg from '../assets/images/cream_innova_hycross_1797522051046.jpg';
import mahindraXuv700Img from '../assets/images/cream_mahindra_xuv700_1797522052357.jpg';
import marutiErtigaImg from '../assets/images/cream_maruti_ertiga_1797522051791.jpg';

export const CAR_PHOTO_MAP: Record<string, string> = {
  'innova crysta': innovaCrystaImg,
  'innova hycross': innovaHycrossImg,
  'maruti ertiga': marutiErtigaImg,
  ertiga: marutiErtigaImg,
  'honda city': hondaCityImg,
  'honda city sedan': hondaCityImg,
  sedan: hondaCityImg,
  'mahindra xuv700': mahindraXuv700Img,
  xuv700: mahindraXuv700Img,
  suv: mahindraXuv700Img,
  tempo: innovaCrystaImg,
  innova: innovaCrystaImg,
  default: innovaCrystaImg,
};

export function getDefaultCarPhotoUrl(carName: string): string {
  const lower = carName.trim().toLowerCase();
  if (!lower) return CAR_PHOTO_MAP.default;

  if (CAR_PHOTO_MAP[lower]) {
    return CAR_PHOTO_MAP[lower];
  }

  for (const [keyword, url] of Object.entries(CAR_PHOTO_MAP)) {
    if (keyword !== 'default' && lower.includes(keyword)) {
      return url;
    }
  }

  return CAR_PHOTO_MAP.default;
}

export function getCarPhotoUrl(car: Pick<Car, 'name' | 'photoUrl'>): string {
  const custom = car.photoUrl?.trim();
  if (custom) return custom;
  return getDefaultCarPhotoUrl(car.name);
}
