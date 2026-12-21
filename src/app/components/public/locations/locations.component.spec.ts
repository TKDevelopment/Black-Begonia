import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { SupabaseService } from '../../../core/supabase/clients/supabase.service';
import { LocationsComponent } from './locations.component';

type GalleryRow = { slug: string; couple_names: string; venue: string | null; cover_image_url: string | null };

describe('LocationsComponent', () => {
  let rows: GalleryRow[];
  let response: () => Promise<{ data: GalleryRow[] | null; error: unknown }>;
  let inSpy: jasmine.Spy;

  function supabaseStub() {
    inSpy = jasmine.createSpy('in').and.callFake(() => ({ eq: () => response() }));
    return {
      getClient: () => ({
        from: () => ({ select: () => ({ in: inSpy }) }),
      }),
    };
  }

  async function render(slug: string): Promise<ComponentFixture<LocationsComponent>> {
    await TestBed.configureTestingModule({
      imports: [LocationsComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ slug })) } },
        { provide: SupabaseService, useValue: supabaseStub() },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LocationsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    rows = [
      { slug: 'nathan-kirsten', couple_names: 'Nate & Kirsten', venue: 'Ocean Cliff, Newport RI', cover_image_url: 'https://example.test/nk.jpg' },
      { slug: 'julianne-james', couple_names: 'Julianne & James', venue: 'Newport Harbor Island Resort, Newport RI', cover_image_url: 'https://example.test/jj.jpg' },
    ];
    response = async () => ({ data: rows, error: null });
  });

  it('renders the not-found view in place for an unknown slug', async () => {
    const fixture = await render('nowhere');

    expect(fixture.componentInstance.notFound).toBeTrue();
    expect(fixture.componentInstance.page).toBeNull();
    expect(fixture.nativeElement.querySelector('app-not-found')).not.toBeNull();
  });

  it('shows featured galleries in the listed order, skipping missing ones', async () => {
    const fixture = await render('newport-ri-wedding-florist');

    expect(inSpy).toHaveBeenCalledWith('slug', ['julianne-james', 'nathan-kirsten', 'marie-brandon']);
    const cards: HTMLAnchorElement[] = Array.from(fixture.nativeElement.querySelectorAll('a.featured-gallery'));
    expect(cards.map((card) => card.getAttribute('href'))).toEqual([
      '/portfolio/julianne-james',
      '/portfolio/nathan-kirsten',
    ]);
    expect(cards[0].querySelector('img')?.getAttribute('alt'))
      .toBe('Wedding flowers at Newport Harbor Island Resort, Newport RI by Black Begonia Florals');
    expect(fixture.nativeElement.querySelector('#featured-galleries-heading')?.textContent?.trim())
      .toBe('Recent weddings');
  });

  it('uses the nearby label where a page has no local weddings yet', async () => {
    rows = [{ slug: 'kaeli-chuck', couple_names: 'Kaeli & Chuck', venue: 'The Haversham Tavern, Westerly RI', cover_image_url: 'https://example.test/kc.jpg' }];
    const fixture = await render('narragansett-ri-wedding-florist');

    expect(fixture.nativeElement.querySelector('#featured-galleries-heading')?.textContent?.trim())
      .toBe('Nearby South County weddings');
  });

  it('hides the section when galleries cannot be loaded', async () => {
    response = async () => ({ data: null, error: { message: 'down' } });
    const fixture = await render('newport-ri-wedding-florist');

    expect(fixture.componentInstance.featuredGalleries).toEqual([]);
    expect(fixture.nativeElement.querySelector('#featured-galleries-heading')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Planning a Newport Wedding?');
  });

  it('skips the query for pages without featured galleries', async () => {
    await render('boston-ma-wedding-florist');

    expect(inSpy).not.toHaveBeenCalled();
  });
});
