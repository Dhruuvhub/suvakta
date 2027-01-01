export interface GalleryImage {
  id: string;
  src: string;
  thumbnail?: string;
  alt: string;
}

const base = "/assets/gallery/du-images";

export const RECAP_IMAGES = [
  ["A full house", "Audience seated in the Miranda House auditorium"],
  ["In the afternoon sun", "Members gathered against a sunlit brick wall"],
  ["On campus", "Group portrait under the palms"],
  ["Between sessions", "Black and white photo of members laughing in the auditorium"],
  ["Taking the floor", "Speakers at the lectern beside the event backdrop"],
  ["A moment of recognition", "A presentation on stage at Miranda House"],
  ["From the front row", "A view across the auditorium from the front row"],
  ["Voices that inspire", "Group photo in front of the Her Story banner"],
  ["At the lectern", "Members sharing the microphone on stage"],
].map(([title, alt], index) => ({
  id: `g0${index + 1}`,
  src: `${base}/du-image-${index + 1}.jpeg`,
  title,
  alt,
}));

function eventPhoto(number: number, alt: string): GalleryImage {
  const path = `${base}/du-image-${number}`;
  return { id: `g${number}`, src: `${path}.webp`, thumbnail: `${path}-thumb.webp`, alt };
}

export const GALLERY_IMAGES: GalleryImage[] = [
  ...RECAP_IMAGES,
  eventPhoto(10, "Four participants beside the ceremonial lamp in front of the stage"),
  eventPhoto(11, "A view from the stage across the packed auditorium"),
  eventPhoto(12, "Two hosts at the Miranda House lectern"),
  eventPhoto(13, "A speaker introducing Samanjasya 4.0 beside the projection screen"),
  eventPhoto(14, "Delegates raising slips of paper beside the Nepal and Netherlands placards"),
  eventPhoto(15, "A delegate addressing the committee, photographed in black and white"),
  eventPhoto(16, "A speaker facing rows of delegates, seen from behind in black and white"),
  eventPhoto(17, "The red brick façade of Miranda House across the lawn"),
  eventPhoto(18, "The audience facing the illuminated stage and red curtains"),
  eventPhoto(19, "Committee members seated around a conference table with microphones"),
  eventPhoto(20, "Delegates holding up placards by the classroom windows"),
  eventPhoto(21, "The delegate representing Pakistan taking notes beside a laptop"),
  eventPhoto(22, "Lok Sabha delegates raising placards in a tiered classroom"),
  eventPhoto(23, "A delegate holding the Russian Federation placard during a session"),
];

export const TOTAL_IMAGES = GALLERY_IMAGES.length;
export const IMG_COLS = 6;
