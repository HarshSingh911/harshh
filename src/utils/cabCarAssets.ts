import hatchbackImg from '../assets/images/cab_type_hatchback_1796056097903.jpg';
import sedanImg from '../assets/images/cab_type_sedan_1796056102988.jpg';
import suvImg from '../assets/images/cab_type_suv_1796056098512.jpg';
import luxuryImg from '../assets/images/cab_type_luxury_1796056100063.jpg';
import { CabCategory } from './cabResultsUtils';

export interface CabSizeVisualMeta {
  category: CabCategory;
  label: string;
  image: string;
  seatsSummary: string;
  bagsSummary: string;
}

export const CAB_SIZE_IMAGE_MAP: Record<CabCategory, string> = {
  Hatchback: hatchbackImg,
  Sedan: sedanImg,
  SUV: suvImg,
  Luxury: luxuryImg,
};

export const CAB_SIZE_FILTER_BOXES: CabSizeVisualMeta[] = [
  {
    category: 'Hatchback',
    label: 'Hatchback',
    image: hatchbackImg,
    seatsSummary: '4 Persons',
    bagsSummary: '2 Bags',
  },
  {
    category: 'Sedan',
    label: 'Sedan',
    image: sedanImg,
    seatsSummary: '4 Persons',
    bagsSummary: '3 Bags',
  },
  {
    category: 'SUV',
    label: 'SUV',
    image: suvImg,
    seatsSummary: '6-7 Persons',
    bagsSummary: '5 Bags',
  },
  {
    category: 'Luxury',
    label: 'Luxury',
    image: luxuryImg,
    seatsSummary: '4 Persons',
    bagsSummary: '3 Bags',
  },
];
