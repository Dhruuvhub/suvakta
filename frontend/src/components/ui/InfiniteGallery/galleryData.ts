export interface GalleryImage {
  id: string;
  src: string;
  alt: string;
}

export const GALLERY_IMAGES: GalleryImage[] = [
  { id: 'g01', src: '/assets/gallery/du-images/du-image-1.jpeg', alt: 'DU Image 1' },
  { id: 'g02', src: '/assets/gallery/du-images/du-image-2.jpeg', alt: 'DU Image 2' },
  { id: 'g03', src: '/assets/gallery/du-images/du-image-3.jpeg', alt: 'DU Image 3' },
  { id: 'g04', src: '/assets/gallery/du-images/du-image-4.jpeg', alt: 'DU Image 4' },
  { id: 'g05', src: '/assets/gallery/du-images/du-image-5.jpeg', alt: 'DU Image 5' },
  { id: 'g06', src: '/assets/gallery/du-images/du-image-6.jpeg', alt: 'DU Image 6' },
  { id: 'g07', src: '/assets/gallery/du-images/du-image-7.jpeg', alt: 'DU Image 7' },
  { id: 'g08', src: '/assets/gallery/du-images/du-image-8.jpeg', alt: 'DU Image 8' },
  { id: 'g09', src: '/assets/gallery/du-images/du-image-9.jpeg', alt: 'DU Image 9' },
  { id: 'g10', src: '/assets/gallery/du-images/du-image-1.jpeg', alt: 'DU Image 10' },
  { id: 'g11', src: '/assets/gallery/du-images/du-image-2.jpeg', alt: 'DU Image 11' },
  { id: 'g12', src: '/assets/gallery/du-images/du-image-3.jpeg', alt: 'DU Image 12' },
  { id: 'g13', src: '/assets/gallery/du-images/du-image-4.jpeg', alt: 'DU Image 13' },
  { id: 'g14', src: '/assets/gallery/du-images/du-image-5.jpeg', alt: 'DU Image 14' },
  { id: 'g15', src: '/assets/gallery/du-images/du-image-6.jpeg', alt: 'DU Image 15' },
  { id: 'g16', src: '/assets/gallery/du-images/du-image-7.jpeg', alt: 'DU Image 16' },
  { id: 'g17', src: '/assets/gallery/du-images/du-image-8.jpeg', alt: 'DU Image 17' },
  { id: 'g18', src: '/assets/gallery/du-images/du-image-9.jpeg', alt: 'DU Image 18' },
  { id: 'g19', src: '/assets/gallery/du-images/du-image-1.jpeg', alt: 'DU Image 19' },
  { id: 'g20', src: '/assets/gallery/du-images/du-image-2.jpeg', alt: 'DU Image 20' },
  { id: 'g21', src: '/assets/gallery/du-images/du-image-3.jpeg', alt: 'DU Image 21' },
  { id: 'g22', src: '/assets/gallery/du-images/du-image-4.jpeg', alt: 'DU Image 22' },
  { id: 'g23', src: '/assets/gallery/du-images/du-image-5.jpeg', alt: 'DU Image 23' },
  { id: 'g24', src: '/assets/gallery/du-images/du-image-6.jpeg', alt: 'DU Image 24' },
];

export const TOTAL_IMAGES = GALLERY_IMAGES.length;
export const IMG_COLS = 6;
export const IMG_ROWS = Math.ceil(TOTAL_IMAGES / IMG_COLS);
