export interface GalleryImage {
  id: string;
  src: string;
  alt: string;
}

export const GALLERY_IMAGES: GalleryImage[] = [
  { id: 'g01', src: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80', alt: 'Mountain lake at sunrise' },
  { id: 'g02', src: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80', alt: 'Woman in colourful dress' },
  { id: 'g03', src: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=80', alt: 'Portrait with soft light' },
  { id: 'g04', src: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=900&q=80', alt: 'City street at night' },
  { id: 'g05', src: 'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=900&q=80', alt: 'Foggy forest path' },
  { id: 'g06', src: 'https://images.unsplash.com/photo-1526779259212-939e64788e3c?auto=format&fit=crop&w=900&q=80', alt: 'Desert sand dunes' },
  { id: 'g07', src: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80', alt: 'Portrait with warm tone' },
  { id: 'g08', src: 'https://images.unsplash.com/photo-1519125323398-675f0ddb6308?auto=format&fit=crop&w=900&q=80', alt: 'Abstract ocean wave' },
  { id: 'g09', src: 'https://images.unsplash.com/photo-1494905998402-395d579af36f?auto=format&fit=crop&w=900&q=80', alt: 'Sports car on road' },
  { id: 'g10', src: 'https://images.unsplash.com/photo-1498557850523-fd3d118b962e?auto=format&fit=crop&w=900&q=80', alt: 'Golden autumn forest' },
  { id: 'g11', src: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80', alt: 'Fashion editorial pose' },
  { id: 'g12', src: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=900&q=80', alt: 'Valley between mountains' },
  { id: 'g13', src: 'https://images.unsplash.com/photo-1477346611705-65d1883cee1e?auto=format&fit=crop&w=900&q=80', alt: 'Foggy morning lake' },
  { id: 'g14', src: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=900&q=80', alt: 'Man portrait close-up' },
  { id: 'g15', src: 'https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=900&q=80', alt: 'Aerial forest landscape' },
  { id: 'g16', src: 'https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?auto=format&fit=crop&w=900&q=80', alt: 'Dog looking at camera' },
  { id: 'g17', src: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80', alt: 'Modern architecture house' },
  { id: 'g18', src: 'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&w=900&q=80', alt: 'Venice canal reflection' },
  { id: 'g19', src: 'https://images.unsplash.com/photo-1432462770865-65b70566d673?auto=format&fit=crop&w=900&q=80', alt: 'Milky Way night sky' },
  { id: 'g20', src: 'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=900&q=80', alt: 'Vibrant street art mural' },
  { id: 'g21', src: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=900&q=80', alt: 'Japan cherry blossoms' },
  { id: 'g22', src: 'https://images.unsplash.com/photo-1510784722466-f2aa240ef2a3?auto=format&fit=crop&w=900&q=80', alt: 'Turquoise tropical water' },
  { id: 'g23', src: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=900&q=80', alt: 'Pink flamingos in water' },
  { id: 'g24', src: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80', alt: 'Colorful food plating' },
];

export const TOTAL_IMAGES = GALLERY_IMAGES.length;
export const IMG_COLS = 6;
export const IMG_ROWS = Math.ceil(TOTAL_IMAGES / IMG_COLS);
