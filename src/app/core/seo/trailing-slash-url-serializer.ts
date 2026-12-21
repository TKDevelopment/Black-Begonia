import { Injectable } from '@angular/core';
import { DefaultUrlSerializer, UrlTree } from '@angular/router';

/**
 * Serializes router URLs with a trailing slash (`/about/`, `/about/?x=1`), so
 * routerLink hrefs and the address bar match the canonical form Netlify
 * serves (spec 015, research R3). Parsing drops the trailing slash first,
 * because the default parser turns `/about/` into an extra empty segment
 * that matches no route (`router.navigateByUrl('/about/')` would fail).
 */
@Injectable()
export class TrailingSlashUrlSerializer extends DefaultUrlSerializer {
  override parse(url: string): UrlTree {
    return super.parse(withoutTrailingSlash(url));
  }

  override serialize(tree: UrlTree): string {
    return withTrailingSlash(super.serialize(tree));
  }
}

export function withoutTrailingSlash(url: string): string {
  const match = /^([^?#]*)(.*)$/.exec(url);
  const path = match?.[1] ?? '';
  const suffix = match?.[2] ?? '';
  const trimmed = path.replace(/\/+$/, '');
  if (trimmed === path || trimmed === '') {
    return url;
  }
  return `${trimmed}${suffix}`;
}

export function withTrailingSlash(url: string): string {
  const match = /^([^?#]*)(.*)$/.exec(url);
  const path = match?.[1] ?? '';
  const suffix = match?.[2] ?? '';
  if (path === '' || path === '/' || path.endsWith('/')) {
    return url;
  }
  return `${path}/${suffix}`;
}
