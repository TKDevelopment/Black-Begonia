import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

/**
 * Not-found view. Besides the visible message it marks the page noindex and
 * writes the `bb-status` marker that src/server.ts turns into an HTTP 404
 * (spec 015, contract §3). Pages that render it in place (unknown gallery,
 * location or workshop) get the same 404 status.
 */
@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-6 py-24 text-center">
      <p class="font-oswald text-xs uppercase tracking-[0.3em] text-[#ea938c]">Not Found</p>
      <h1 class="mt-4 font-cormorant text-5xl text-stone-900">This page is not available.</h1>
      <p class="mt-4 max-w-xl text-base leading-7 text-stone-600">
        The link may be expired, retired, or unavailable.
      </p>
      <a routerLink="/" class="mt-8 inline-flex items-center justify-center rounded-xl bg-stone-900 px-5 py-3 text-sm font-medium text-white">
        Return Home
      </a>
    </section>
  `,
})
export class NotFoundComponent implements OnInit, OnDestroy {
  private readonly meta = inject(Meta);

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex,nofollow' });
    this.meta.updateTag({ name: 'bb-status', content: '404' });
  }

  ngOnDestroy(): void {
    this.meta.removeTag("name='bb-status'");
  }
}
