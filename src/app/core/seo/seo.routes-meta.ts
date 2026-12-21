// Static-page metadata. Location pages take theirs from locations.data.ts
// (LOCATION_PAGES), so they are not repeated here.
export type RouteMeta = {
  path: string; // app route path as navigated (no leading slash)
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
};

export const ROUTE_META: RouteMeta[] = [
  {
    path: '',
    title: 'Black Begonia Florals | Rhode Island Wedding Florist',
    description:
      'New England wedding florist led by Becca Shappy. Specializing in bridal bouquets, ceremony flowers, reception florals & event design across RI, CT & MA.',
    keywords: [
      'Becca Shappy',
      'Shecca Bappy',
      'Black Begonia Florals',
      'New England Wedding Florist',
      'Rhode Island Wedding Florist',
      'Connecticut Wedding Florist',
      'Massachusetts Wedding Florist',
      'Providence Wedding Flowers',
      'Newport Wedding Florist',
      'Luxury Wedding Florist New England',
      'Wedding Bouquets RI CT MA',
      'Bridal Party Flowers',
      'Wedding Ceremony Flowers',
      'Wedding Reception Flowers',
      'Event Florist Rhode Island',
      'Event Flowers Connecticut',
      'Event Flowers Massachusetts',
      'Custom Wedding Florist',
      'Wedding Arch Flowers',
      'Floral Installations',
      'Centerpiece Designs',
      'Seasonal Wedding Flowers',
      'Romantic Wedding Flowers',
      'Garden-Style Bouquets',
      'Whimsical Wedding Flowers',
      'Modern Wedding Florist',
      'Classic Wedding Florals',
      'Rustic Wedding Flowers',
      'New England Event Design',
      'Bouquet Inspiration RI',
      'Best Wedding Florist New England'
    ]
  },
  {
    path: 'portfolio',
    title: 'Wedding Flower Portfolio | Bouquets, Ceremonies & Receptions',
    description:
      'Real weddings by Black Begonia Florals: bridal bouquets, ceremony arches and reception centerpieces from Newport, Watch Hill and across New England.',
    keywords: [
      'Wedding Flower Portfolio',
      'Wedding Bouquets Gallery',
      'Ceremony Flower Designs',
      'Reception Flower Ideas',
      'Event Floral Portfolio',
      'Bridal Bouquet Inspiration',
      'New England Weddings',
      'Luxury Wedding Florals',
      'Custom Floral Arrangements',
      'Rustic Wedding Bouquets',
      'Romantic Wedding Flowers',
      'Boho Wedding Flowers',
      'Classic Wedding Bouquets',
      'Seasonal Flower Arrangements',
      'Fall Wedding Flowers',
      'Spring Wedding Bouquets',
      'Summer Wedding Flowers',
      'Winter Wedding Florals',
      'Providence Wedding Florist',
      'Newport Wedding Flowers',
      'Connecticut Event Florist',
      'Massachusetts Wedding Flowers',
      'Ceremony Arch Florals',
      'Reception Centerpieces',
      'Floral Installations Portfolio',
      'Outdoor Wedding Flowers',
      'Indoor Wedding Floral Designs',
      'Bridal Party Flower Gallery',
      'Boutonnieres & Corsages',
      'Luxury Bouquet Portfolio'
    ]
  },
  {
    path: 'services/weddings',
    title: 'Rhode Island Wedding Florist Services | Black Begonia',
    description:
      'Bouquets, ceremony arches, centerpieces and installations for Newport, Watch Hill and South County weddings. Custom designs from a Rhode Island studio.',
    keywords: [
      'Wedding Florist Services',
      'Wedding Floral Design',
      'Rhode Island Wedding Florist',
      'New England Wedding Florist',
      'Luxury Wedding Flowers',
      'Ceremony Flower Installations',
      'Reception Centerpieces',
      'Bridal Bouquet Designer'
    ]
  },
  {
    path: 'services/general',
    title: 'Event Flowers & Custom Arrangements | Black Begonia',
    description:
      'Flowers for showers, rehearsal dinners, corporate events and celebrations across Rhode Island and coastal Connecticut, designed in our studio.',
    keywords: [
      'Event Florals Rhode Island',
      'Floral Subscriptions',
      'Custom Florist Rhode Island',
      'Sympathy Flowers',
      'Floral Installations',
      'General Floral Services',
      'Luxury Florist New England'
    ]
  },
  {
    path: 'inquiries',
    title: 'Check Your Wedding Date | Black Begonia Florals',
    description:
      'Tell us about your wedding or event and Becca will follow up to check availability and plan a consultation. Serving Rhode Island and coastal CT.',
    keywords: [
      'Contact Wedding Florist',
      'Book Wedding Consultation',
      'Rhode Island Wedding Flowers',
      'Connecticut Wedding Florist',
      'Massachusetts Wedding Florist',
      'New England Wedding Flowers',
      'Luxury Florist Booking',
      'Wedding Floral Consultation',
      'Event Consultation New England',
      'Schedule Florist Appointment',
      'Wedding Inquiry Form',
      'Wedding Flower Booking RI',
      'Newport Wedding Consultation',
      'Providence Wedding Florist Contact',
      'Contact Becca Shappy Florist',
      'Bridal Flower Consultation',
      'Reception Flower Planning',
      'Ceremony Flower Planning',
      'Destination Wedding Flowers New England',
      'Luxury Event Consultation',
      'Wedding Flower Packages RI',
      'Wedding Florist Near Me',
      'Bridal Party Flower Booking',
      'Book Ceremony Florist',
      'Book Reception Florals',
      'Wedding Vendor Contact RI',
      'Wedding Vendor Contact CT',
      'Wedding Vendor Contact MA',
      'Inquire About Wedding Flowers',
      'Plan Wedding Flowers Rhode Island'
    ]
  },
  {
    path: 'inquiries/weddings',
    title: 'Wedding Inquiry | Black Begonia Florals',
    description:
      'Submit your wedding floral inquiry with Black Begonia Florals to begin planning bouquets, ceremony flowers, reception florals, and custom design for your event.',
    keywords: [
      'Wedding Inquiry Form',
      'Wedding Florist Inquiry',
      'Book Wedding Florist',
      'Wedding Flowers Rhode Island',
      'New England Wedding Florist'
    ]
  },
  {
    path: 'inquiries/general',
    title: 'General Floral Inquiry | Black Begonia Florals',
    description:
      'Inquire about event florals, subscriptions, sympathy flowers, and custom floral design with Black Begonia Florals.',
    keywords: [
      'General Floral Inquiry',
      'Event Florist Inquiry',
      'Sympathy Flowers Inquiry',
      'Subscription Flowers Inquiry',
      'Custom Florist Rhode Island'
    ]
  },
  {
    path: 'about',
    title: 'About Black Begonia Florals | Becca Shappy',
    description:
      'Learn more about Black Begonia Florals and Becca Shappy, a Rhode Island wedding florist creating romantic, elevated floral design throughout New England.',
    keywords: [
      'About Black Begonia Florals',
      'Becca Shappy Florist',
      'Rhode Island Wedding Florist',
      'New England Floral Designer'
    ]
  },
  {
    path: 'testimonials',
    title: 'Client Testimonials | Black Begonia Florals',
    description:
      'Read reviews from couples and clients who worked with Black Begonia Florals for wedding flowers and floral design across Rhode Island and New England.',
    keywords: [
      'Florist Reviews',
      'Wedding Florist Testimonials',
      'Black Begonia Florals Reviews',
      'Rhode Island Wedding Florist Reviews'
    ]
  },
  {
    path: 'workshops',
    title: 'Floral Design Workshops in Rhode Island | Black Begonia',
    description:
      'Hands-on floral workshops with Becca Shappy: seasonal arrangements, wreaths and design basics in a small, relaxed group. See upcoming dates.',
    keywords: [
      'Floral Workshops',
      'Flower Arranging Workshop',
      'Rhode Island Floral Workshop',
      'Black Begonia Florals Workshop'
    ]
  },
  {
    path: 'privacy-policy',
    title: 'Privacy Policy | Black Begonia Florals',
    description:
      'Read the privacy policy for Black Begonia Florals.'
  },
  {
    path: 'terms-and-conditions',
    title: 'Terms and Conditions | Black Begonia Florals',
    description:
      'Read the terms and conditions for Black Begonia Florals.'
  },
  {
    path: 'locations',
    title: 'Wedding Florist in Newport, Watch Hill & Rhode Island',
    description:
      'Black Begonia designs wedding flowers across Newport County, South County and coastal Connecticut. See the towns and venues we serve.',
    keywords: [
      'Rhode Island Wedding Florist',
      'New England Wedding Florist',
      'Locations Wedding Florist',
      'Newport Wedding Florist',
      'Watch Hill Wedding Florist',
      'Providence Wedding Florist',
      'Narragansett Wedding Florist',
      'Westerly Wedding Florist',
      'Mystic CT Wedding Florist',
      'Boston MA Wedding Florist'
    ]
  }
];

/** Spec 015 (B1): the one source of a static page's title and description. */
export function routeMeta(path: string): RouteMeta | undefined {
  const normalized = path.replace(/^\/+|\/+$/g, '').toLowerCase();
  return ROUTE_META.find((meta) => meta.path.toLowerCase() === normalized);
}

/** Like routeMeta(), for pages that must have an entry; a missing one is a coding error. */
export function requiredRouteMeta(path: string): RouteMeta {
  const meta = routeMeta(path);
  if (!meta) throw new Error(`No ROUTE_META entry for "${path}"`);
  return meta;
}
