import { CommonModule, NgOptimizedImage, isPlatformBrowser } from '@angular/common';
import { Component, HostListener, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../../../core/supabase/clients/supabase.service';
import { SeoService } from '../../../core/seo/seo.service';
import { JsonLdService } from '../../../core/seo/jsonld.service';
import { WebsiteAnalyticsService } from '../../../core/analytics/website-analytics.service';
import { siteUrl } from '../../../core/seo/site-url';
import { NotFoundComponent } from '../not-found/not-found.component';
import { locationForGallery } from '../locations/locations.data';

interface PortfolioImage {
  image_id: string;
  gallery_id: string;
  alt_text: string | null;
  view_order: number;
  is_visible: boolean;
  thumb_url: string;
  full_url: string;
  created_at: string;
}

interface PortfolioGalleryRecord {
  gallery_id: string;
  slug: string;
  couple_names: string;
  venue: string;
  cover_image_url: string;
  hero_image_url: string | null;
  description: string | null;
}

interface PortfolioGalleryImageViewModel {
  imageId: string;
  thumbUrl: string;
  fullUrl: string;
  altText: string;
  viewOrder: number;
}

interface PortfolioGalleryViewModel {
  slug: string;
  coupleNames: string;
  venue: string;
  heroAlt: string;
  /** Spec 015 (C3): the location page for "More [City] weddings", if any. */
  location: { city: string; slug: string } | null;
  coverImage: string;
  heroImage?: string;
  description?: string;
  images: PortfolioGalleryImageViewModel[];
}

@Component({
  selector: 'app-portfolio-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, NgOptimizedImage, NotFoundComponent],
  templateUrl: './portfolio-detail.component.html',
  styleUrl: './portfolio-detail.component.scss'
})
export class PortfolioDetailComponent implements OnInit {
  gallery?: PortfolioGalleryViewModel;
  loading = true;
  errorMessage = '';
  notFound = false;

  loadedImages: Record<string, boolean> = {};
  selectedImage: PortfolioGalleryImageViewModel | null = null;
  isDesktop = false;
  private readonly isBrowser: boolean;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private supabase: SupabaseService,
    private seo: SeoService,
    private jsonLd: JsonLdService,
    private analytics: WebsiteAnalyticsService,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  async ngOnInit(): Promise<void> {
    this.updateScreenSize();

    this.route.paramMap.subscribe(async params => {
      const slug = params.get('slug');

      if (!slug) {
        this.router.navigate(['/portfolio']);
        return;
      }

      this.loading = true;

      const startTime = Date.now();

      await this.loadGallery(slug);

      const elapsed = Date.now() - startTime;
      const remaining = Math.max(1000 - elapsed, 0);

      setTimeout(() => {
        this.loading = false;
      }, remaining);
    });

    this.seo.setPageMeta({
      title: 'Black Begonia Florals | Rhode Island Wedding Florist',
      description:
        'Black Begonia Florals creates luxury wedding flowers and fine art floral design across Rhode Island, Newport, Watch Hill, and New England.',
      url: siteUrl('/'),
      image: 'https://blackbegoniaflorals.com/assets/images/og-default.png',
      keywords: [
        'Black Begonia Florals',
        'Rhode Island Wedding Florist',
        'Newport Wedding Florist',
        'Watch Hill Wedding Florist',
        'New England Wedding Florist'
      ]
    });

    this.jsonLd.clearPageSchemas();
    this.jsonLd.setLocalBusiness();
    this.jsonLd.setWebsite();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateScreenSize();

    if (!this.isDesktop && this.selectedImage) {
      this.closeImageModal();
    }
  }

  onImageLoad(imageKey: string): void {
    this.loadedImages[imageKey] = true;
  }

  openImageModal(image: PortfolioGalleryImageViewModel): void {
    if (!this.isBrowser || !this.isDesktop) {
      return;
    }

    this.selectedImage = image;
    document.body.style.overflow = 'hidden';
  }

  closeImageModal(): void {
    this.selectedImage = null;

    if (!this.isBrowser) {
      return;
    }

    document.body.style.overflow = '';
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.selectedImage) {
      this.closeImageModal();
    }
  }

  private updateScreenSize(): void {
    if (!this.isBrowser) {
      this.isDesktop = false;
      return;
    }

    this.isDesktop = window.innerWidth >= 768;
  }

  private async loadGallery(slug: string): Promise<void> {
    this.loading = true;
    this.errorMessage = '';
    this.notFound = false;
    this.loadedImages = {};
    this.closeImageModal();

    try {
      const { data: galleryRecord, error: galleryError } = await this.supabase.getClient()
        .from('portfolio_galleries')
        .select(`
          gallery_id,
          slug,
          couple_names,
          venue,
          cover_image_url,
          hero_image_url,
          description
        `)
        .eq('slug', slug)
        .single();

      if (!galleryRecord && (!galleryError || galleryError.code === 'PGRST116')) {
        // Spec 015 (A2): unknown gallery renders the not-found view in place so the server answers 404.
        this.gallery = undefined;
        this.notFound = true;
        return;
      }

      if (galleryError || !galleryRecord) {
        console.error('Error fetching gallery:', galleryError);
        this.errorMessage = 'Failed to load gallery.';
        return;
      }

      const { data: images, error: imagesError } = await this.supabase.getClient()
        .from('portfolio_images')
        .select(`
          image_id,
          gallery_id,
          alt_text,
          view_order,
          is_visible,
          thumb_url,
          full_url,
          created_at
        `)
        .eq('gallery_id', galleryRecord.gallery_id)
        .eq('is_visible', true)
        .order('view_order', { ascending: true });

      if (imagesError) {
        console.error('Error fetching gallery images:', imagesError);
        this.errorMessage = 'Failed to load gallery images.';
        return;
      }

      this.gallery = this.mapGalleryToViewModel(
        galleryRecord as PortfolioGalleryRecord,
        (images ?? []) as PortfolioImage[]
      );
      this.applyGallerySeo(this.gallery);
      this.analytics.trackContent('portfolio');
    } catch (error) {
      console.error('Unexpected gallery load error:', error);
      this.errorMessage = 'Failed to load gallery.';
    }
  }

  private mapGalleryToViewModel(
    gallery: PortfolioGalleryRecord,
    images: PortfolioImage[]
  ): PortfolioGalleryViewModel {
    const fallbackAlt = galleryAltText(gallery);
    const location = locationForGallery(gallery.slug);
    return {
      slug: gallery.slug,
      coupleNames: gallery.couple_names,
      venue: gallery.venue,
      heroAlt: fallbackAlt,
      location: location ? { city: location.city, slug: location.slug } : null,
      coverImage: gallery.cover_image_url,
      heroImage: gallery.hero_image_url || gallery.cover_image_url,
      description: gallery.description || '',
      images: images.map(img => ({
        imageId: img.image_id,
        thumbUrl: img.thumb_url,
        fullUrl: img.full_url,
        altText: isPlaceholderAlt(img.alt_text) ? fallbackAlt : (img.alt_text as string).trim(),
        viewOrder: img.view_order
      }))
    };
  }

  private applyGallerySeo(gallery: PortfolioGalleryViewModel): void {
    const url = siteUrl(`/portfolio/${gallery.slug}`);
    const image = gallery.heroImage || gallery.coverImage;
    const description =
      gallery.description?.trim() ||
      `Explore the ${gallery.coupleNames} floral gallery from ${gallery.venue}, designed by Black Begonia Florals.`;

    this.seo.setPageMeta({
      title: `${gallery.coupleNames} | Wedding Flower Portfolio | Black Begonia Florals`,
      description,
      url,
      image,
      type: 'article',
      keywords: [
        gallery.coupleNames,
        gallery.venue,
        'Wedding flower portfolio',
        'Rhode Island wedding florist',
        'Black Begonia Florals',
      ],
    });

    this.jsonLd.clearPageSchemas();
    this.jsonLd.setLocalBusiness();
    this.jsonLd.setWebsite();
    this.jsonLd.setBreadcrumbs([
      { name: 'Home', url: siteUrl('/') },
      { name: 'Portfolio', url: siteUrl('/portfolio') },
      { name: gallery.coupleNames, url },
    ]);
    this.jsonLd.setPortfolioGallery({
      name: `${gallery.coupleNames} Wedding Flower Portfolio`,
      url,
      description,
      image,
      location: gallery.venue,
      images: gallery.images.map((item) => item.fullUrl).filter((item) => !!item),
    });
  }
}

/** Spec 015 (B4): empty alt text or an upload placeholder ("… gallery image 12"). */
export function isPlaceholderAlt(altText: string | null | undefined): boolean {
  const value = altText?.trim() ?? '';
  return !value || /gallery image \d+$/i.test(value);
}

/** Spec 015 (B4): the display alt text used when an image has none of its own. */
export function galleryAltText(gallery: { couple_names: string; venue: string | null }): string {
  const venue = gallery.venue?.trim();
  return venue
    ? `Wedding flowers at ${venue} by Black Begonia Florals`
    : `${gallery.couple_names} wedding flowers by Black Begonia Florals`;
}
