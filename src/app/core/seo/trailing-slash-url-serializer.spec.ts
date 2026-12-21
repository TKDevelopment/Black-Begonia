import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, UrlSerializer, provideRouter } from '@angular/router';
import { TrailingSlashUrlSerializer, withTrailingSlash, withoutTrailingSlash } from './trailing-slash-url-serializer';

@Component({ standalone: true, template: '' })
class BlankComponent {}

describe('TrailingSlashUrlSerializer', () => {
  const serializer = new TrailingSlashUrlSerializer();

  it('leaves the root alone', () => {
    expect(serializer.serialize(serializer.parse('/'))).toBe('/');
  });

  it('appends a slash to page paths', () => {
    expect(serializer.serialize(serializer.parse('/about'))).toBe('/about/');
    expect(serializer.serialize(serializer.parse('/locations/newport-ri-wedding-florist')))
      .toBe('/locations/newport-ri-wedding-florist/');
  });

  it('puts the slash before the query string and fragment', () => {
    expect(serializer.serialize(serializer.parse('/inquiries?utm_source=instagram&utm_medium=social')))
      .toBe('/inquiries/?utm_source=instagram&utm_medium=social');
    expect(serializer.serialize(serializer.parse('/about#team'))).toBe('/about/#team');
  });

  it('never doubles the slash', () => {
    expect(withTrailingSlash('/about/')).toBe('/about/');
    expect(withTrailingSlash('/about/?x=1')).toBe('/about/?x=1');
    expect(withTrailingSlash('')).toBe('');
  });

  it('parses a slashed URL to the same tree as the unslashed one', () => {
    const slashed = serializer.parse('/portfolio/emily-tim/');
    const plain = serializer.parse('/portfolio/emily-tim');
    expect(serializer.serialize(slashed)).toBe(serializer.serialize(plain));
  });

  it('drops the trailing slash before parsing', () => {
    expect(withoutTrailingSlash('/about/')).toBe('/about');
    expect(withoutTrailingSlash('/about/?x=1#top')).toBe('/about?x=1#top');
    expect(withoutTrailingSlash('/about')).toBe('/about');
    expect(withoutTrailingSlash('/')).toBe('/');
    expect(new TrailingSlashUrlSerializer().parse('/about/').root.children['primary'].segments.map(s => s.path))
      .toEqual(['about']);
  });

  describe('with the router', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([
            { path: 'about', component: BlankComponent },
            { path: 'workshops/:series/:date/reserve', component: BlankComponent },
          ]),
          { provide: UrlSerializer, useClass: TrailingSlashUrlSerializer },
        ],
      });
    });

    it('builds slashed URLs from link arrays', () => {
      const router = TestBed.inject(Router);
      const tree = router.createUrlTree(['/workshops', 'spring-series', '2027-04-10', 'reserve'], {
        queryParams: { seat: '2' },
      });
      expect(router.serializeUrl(tree)).toBe('/workshops/spring-series/2027-04-10/reserve/?seat=2');
    });

    it('navigates to slashed URLs', async () => {
      const router = TestBed.inject(Router);
      expect(await router.navigateByUrl('/about/')).toBeTrue();
      expect(router.url).toBe('/about/');
    });
  });
});
