import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { NotFoundComponent } from './not-found.component';

describe('NotFoundComponent', () => {
  let meta: Meta;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [NotFoundComponent],
      providers: [provideRouter([])],
    });
    meta = TestBed.inject(Meta);
    meta.removeTag("name='robots'");
  });

  it('marks the page noindex and writes the 404 marker for the server', () => {
    const fixture = TestBed.createComponent(NotFoundComponent);
    fixture.detectChanges();

    expect(meta.getTag("name='robots'")?.content).toBe('noindex,nofollow');
    const marker = meta.getTag("name='bb-status'");
    expect(marker?.content).toBe('404');
    expect(marker?.outerHTML).toBe('<meta name="bb-status" content="404">');
    expect(fixture.nativeElement.textContent).toContain('This page is not available.');
  });

  it('removes the marker when the view is destroyed', () => {
    const fixture = TestBed.createComponent(NotFoundComponent);
    fixture.detectChanges();
    fixture.destroy();

    expect(meta.getTag("name='bb-status'")).toBeNull();
  });
});
