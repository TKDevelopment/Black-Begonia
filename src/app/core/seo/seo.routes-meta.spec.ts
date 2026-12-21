import { LOCATION_PAGES } from '../../components/public/locations/locations.data';
import { ROUTE_META, requiredRouteMeta, routeMeta } from './seo.routes-meta';

describe('page titles and descriptions (spec 015, B1)', () => {
  const pages = [
    ...ROUTE_META.map((meta) => ({ path: meta.path, title: meta.title, description: meta.description })),
    ...LOCATION_PAGES.map((page) => ({
      path: `locations/${page.slug}`,
      title: page.metaTitle,
      description: page.metaDescription,
    })),
  ];

  it('lists each page once', () => {
    const paths = pages.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('gives every page a unique title of at most 60 characters', () => {
    const titles = pages.map((page) => page.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const page of pages) {
      expect(page.title.length).withContext(page.path).toBeLessThanOrEqual(60);
    }
  });

  it('gives every page a unique description of at most 160 characters', () => {
    const descriptions = pages.map((page) => page.description);
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const page of pages) {
      expect(page.description.length).withContext(page.path).toBeLessThanOrEqual(160);
    }
  });

  it('has no entry for /services, which is not a page', () => {
    expect(routeMeta('services')).toBeUndefined();
  });

  it('looks pages up with or without slashes', () => {
    expect(routeMeta('/services/weddings/')?.title).toBe('Rhode Island Wedding Florist Services | Black Begonia');
    expect(routeMeta('')?.path).toBe('');
    expect(() => requiredRouteMeta('nope')).toThrowError(/nope/);
  });
});
