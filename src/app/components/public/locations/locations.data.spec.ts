import { LOCATION_PAGES, locationForGallery } from './locations.data';

// The published galleries (data-model.md, 2026-12-21).
const KNOWN_GALLERY_SLUGS = [
  'emily-tim',
  'julianne-james',
  'madison-patrick',
  'lindsay-matt',
  'melanie-robert',
  'fizz-frites',
  'kaeli-chuck',
  'marie-brandon',
  'nathan-kirsten',
  'virginia-eddy',
];

describe('location page data (spec 015)', () => {
  it('features only known galleries, at most 3 per page', () => {
    for (const page of LOCATION_PAGES) {
      expect(page.featuredGallerySlugs.length).withContext(page.slug).toBeLessThanOrEqual(3);
      for (const slug of page.featuredGallerySlugs) {
        expect(KNOWN_GALLERY_SLUGS).withContext(page.slug).toContain(slug);
      }
    }
  });

  it('matches the featured lists in data-model.md', () => {
    const featured = (slug: string) => LOCATION_PAGES.find((page) => page.slug === slug);
    expect(featured('newport-ri-wedding-florist')?.featuredGallerySlugs)
      .toEqual(['julianne-james', 'nathan-kirsten', 'marie-brandon']);
    expect(featured('narragansett-ri-wedding-florist')?.featuredLabel).toBe('Nearby South County weddings');
    expect(featured('mystic-ct-wedding-florist')?.featuredLabel).toBe('Nearby weddings');
    expect(featured('boston-ma-wedding-florist')?.featuredGallerySlugs).toEqual([]);
  });

  it('links each gallery back to its own town only', () => {
    const city = (slug: string) => locationForGallery(slug)?.city ?? null;
    expect(city('emily-tim')).toBe('Westerly');
    expect(city('kaeli-chuck')).toBe('Westerly');
    expect(city('lindsay-matt')).toBe('Watch Hill');
    expect(city('julianne-james')).toBe('Newport');
    expect(city('nathan-kirsten')).toBe('Newport');
    expect(city('marie-brandon')).toBe('Newport');
    expect(city('melanie-robert')).toBe('Bristol');
    expect(city('virginia-eddy')).toBeNull();
    expect(city('madison-patrick')).toBeNull();
    expect(city('fizz-frites')).toBeNull();
  });

  it('publishes no draft placeholders', () => {
    expect(JSON.stringify(LOCATION_PAGES)).not.toMatch(/\[Becca/);
  });
});
