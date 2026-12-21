import { Injectable, Inject } from '@angular/core';
import { Router, NavigationEnd, ActivatedRouteSnapshot } from '@angular/router';
import { filter } from 'rxjs/operators';
import { SeoService } from './seo.service';
import { routeMeta } from './seo.routes-meta';
import { DOCUMENT } from '@angular/common';
import { JsonLdService } from './jsonld.service';
import { SITE_ORIGIN, siteUrl } from './site-url';

/**
 * Pages that must never appear in search results: sign-in and password
 * screens, the post-inquiry thank-you page, client payment links, the CRM and
 * workshop booking flows (spec 015). Matched against the lowercase path
 * without leading or trailing slashes.
 */
const NOINDEX_PATHS = /^(?:login|password-recovery|change-password|inquiries\/success|pay(?:\/.*)?|admin(?:\/.*)?|workshop-booking(?:\/.*)?)$/;

export function isNoindexPath(path: string): boolean {
  return NOINDEX_PATHS.test(path.replace(/^\/+|\/+$/g, '').toLowerCase());
}

@Injectable({ providedIn: 'root' })
export class SeoRouteListenerService {
  constructor(
    private router: Router,
    private seo: SeoService,
    private jsonLd: JsonLdService,
    @Inject(DOCUMENT) private doc: Document
  ) {}

  init(domain = SITE_ORIGIN) {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      const urlTree = this.router.parseUrl(e.urlAfterRedirects || e.url);
      const path = (urlTree.root.children['primary']?.segments.map(s => s.path).join('/') || '').toLowerCase();
      const meta = routeMeta(path);
      const canonicalUrl = siteUrl(path);
      this.jsonLd.clearPageSchemas();

      if (this.isNotFoundRoute()) {
        // Spec 015 (A2): never mark the not-found view indexable.
        this.seo.setPageMeta({ url: canonicalUrl, keywords: [], robots: 'noindex,nofollow' });
      } else if (isNoindexPath(path)) {
        this.seo.setPageMeta({ url: canonicalUrl, keywords: [], robots: 'noindex,nofollow' });
      } else if (meta) {
        this.seo.setPageMeta({
          title: meta.title,
          description: meta.description,
          url: canonicalUrl,
          image: meta.image || `${domain}/assets/images/og-default.png`,
          keywords: meta.keywords || []
        });
      } else if (!/^workshops\/[^/]+$/.test(path)) {
        this.seo.setPageMeta({ url: canonicalUrl, keywords: [] });
      }
    });
  }

  private isNotFoundRoute(): boolean {
    let snapshot: ActivatedRouteSnapshot | null | undefined = this.router.routerState?.snapshot?.root;
    while (snapshot?.firstChild) {
      snapshot = snapshot.firstChild;
    }
    return snapshot?.data?.['analytics']?.pageCategory === 'not_found';
  }
}
