import { CommonModule, NgOptimizedImage } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  getLocationPageBySlug,
  LocationPageData
} from './locations.data';
import { SupabaseService } from '../../../core/supabase/clients/supabase.service';
import { SeoService } from '../../../core/seo/seo.service';
import { JsonLdService } from '../../../core/seo/jsonld.service';
import { AnalyticsActionDirective } from '../../../shared/directives/analytics-action.directive';
import { NotFoundComponent } from '../not-found/not-found.component';
import { siteUrl } from '../../../core/seo/site-url';

export interface FeaturedGalleryCard {
  slug: string;
  coupleNames: string;
  venue: string;
  coverImage: string;
  altText: string;
}

interface FeaturedGalleryRow {
  slug: string;
  couple_names: string;
  venue: string | null;
  cover_image_url: string | null;
}

@Component({
  selector: 'app-location-page',
  standalone: true,
  imports: [CommonModule, RouterModule, NgOptimizedImage, AnalyticsActionDirective, NotFoundComponent],
  templateUrl: './locations.component.html',
  styleUrl: './locations.component.scss'
})
export class LocationsComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly jsonLd = inject(JsonLdService);
  private readonly supabase = inject(SupabaseService);

  page: LocationPageData | null = null;
  notFound = false;
  featuredGalleries: FeaturedGalleryCard[] = [];
  private sub?: Subscription;
  private featuredRequest = 0;

  ngOnInit(): void {
    this.sub = this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug') ?? '';
      const page = getLocationPageBySlug(slug);

      if (!page) {
        // Spec 015 (A2): render the not-found view in place so the server answers 404.
        this.page = null;
        this.notFound = true;
        this.featuredGalleries = [];
        return;
      }

      this.page = page;
      this.notFound = false;
      void this.loadFeaturedGalleries(page);

      const url = siteUrl(`/locations/${page.slug}`);

      this.seo.setPageMeta({
        title: page.metaTitle,
        description: page.metaDescription,
        url,
        image: `https://blackbegoniaflorals.com/${page.heroImage}`,
        keywords: page.keywords,
        type: 'website'
      });

      this.jsonLd.setLocationPage({
        name: `Black Begonia Florals | ${page.city} Wedding Florist`,
        url,
        description: page.metaDescription,
        image: `https://blackbegoniaflorals.com/${page.heroImage}`,
        areaServed: [page.city, page.region, page.state, 'Rhode Island', 'New England'],
        keywords: page.keywords,
        faq: page.faqs
      });

      this.jsonLd.setBreadcrumbs([
        { name: 'Home', url: siteUrl('/') },
        { name: 'Locations', url: siteUrl('/locations') },
        { name: `${page.city}`, url }
      ]);
    });
  }

  get featuredLabel(): string {
    return this.page?.featuredLabel ?? 'Recent weddings';
  }

  /**
   * Spec 015 (B3): load the page's featured galleries, active only, in the
   * order listed. Missing or inactive galleries, and any load error, are
   * skipped silently: the section simply shows fewer cards or none.
   */
  private async loadFeaturedGalleries(page: LocationPageData): Promise<void> {
    const request = ++this.featuredRequest;
    this.featuredGalleries = [];
    const slugs = page.featuredGallerySlugs;
    if (!slugs.length) return;

    try {
      const { data, error } = await this.supabase.getClient()
        .from('portfolio_galleries')
        .select('slug, couple_names, venue, cover_image_url')
        .in('slug', slugs)
        .eq('is_active', true);

      if (error || request !== this.featuredRequest) return;

      const rows = (data ?? []) as FeaturedGalleryRow[];
      this.featuredGalleries = slugs
        .map((slug) => rows.find((row) => row.slug === slug))
        .filter((row): row is FeaturedGalleryRow => !!row && !!row.cover_image_url)
        .slice(0, 3)
        .map((row) => ({
          slug: row.slug,
          coupleNames: row.couple_names,
          venue: row.venue ?? '',
          coverImage: row.cover_image_url ?? '',
          altText: row.venue
            ? `Wedding flowers at ${row.venue} by Black Begonia Florals`
            : `${row.couple_names} wedding flowers by Black Begonia Florals`,
        }));
    } catch {
      // Featured galleries are an enhancement; the page stands without them.
    }
  }

  trackByIndex(index: number): number {
    return index;
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}
