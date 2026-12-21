import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, Subject } from 'rxjs';
import { AnalyticsPreferenceService } from '../../../../core/analytics/analytics-preference.service';
import { AnalyticsRuntimeState } from '../../../../core/analytics/analytics.models';
import { WebsiteAnalyticsService } from '../../../../core/analytics/website-analytics.service';
import { AnalyticsPreferencesComponent } from './analytics-preferences.component';

describe('AnalyticsPreferencesComponent', () => {
  let fixture: ComponentFixture<AnalyticsPreferencesComponent>;
  let component: AnalyticsPreferencesComponent;
  let state: BehaviorSubject<AnalyticsRuntimeState>;
  let changes: Subject<void>;
  let preference: jasmine.SpyObj<AnalyticsPreferenceService>;

  beforeEach(async () => {
    state = new BehaviorSubject<AnalyticsRuntimeState>('awaiting_opt_in');
    changes = new Subject<void>();
    preference = jasmine.createSpyObj<AnalyticsPreferenceService>(
      'AnalyticsPreferenceService',
      ['getChoice', 'isInternalBrowser', 'browserGpcEnabled', 'setChoice', 'setInternalBrowser'],
      { changes$: changes.asObservable() }
    );
    preference.getChoice.and.returnValue(null);
    preference.isInternalBrowser.and.returnValue(false);
    preference.browserGpcEnabled.and.returnValue(false);
    preference.setChoice.and.returnValue(true);
    preference.setInternalBrowser.and.returnValue(true);

    await TestBed.configureTestingModule({
      imports: [AnalyticsPreferencesComponent],
      providers: [
        provideRouter([]),
        { provide: AnalyticsPreferenceService, useValue: preference },
        {
          provide: WebsiteAnalyticsService,
          useValue: { state: 'awaiting_opt_in', state$: state.asObservable() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AnalyticsPreferencesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('offers a balanced opt-in prompt without blocking public content', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Analytics is off');
    expect(text).toContain('Enable analytics');
    expect(text).toContain('Keep analytics off');
  });

  it('persists enable, disable, and reversible internal-browser choices', () => {
    component.enable();
    component.disable();
    component.setInternalBrowser(true);
    component.setInternalBrowser(false);
    expect(preference.setChoice).toHaveBeenCalledWith('enabled');
    expect(preference.setChoice).toHaveBeenCalledWith('disabled');
    expect(preference.setInternalBrowser).toHaveBeenCalledWith(true);
    expect(preference.setInternalBrowser).toHaveBeenCalledWith(false);
  });

  it('explains GPC and keeps the dialog keyboard-addressable', () => {
    preference.browserGpcEnabled.and.returnValue(true);
    fixture = TestBed.createComponent(AnalyticsPreferencesComponent);
    component = fixture.componentInstance;
    component.open = true;
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    expect(dialog.textContent).toContain('Global Privacy Control');
    expect(dialog.getAttribute('tabindex')).toBe('-1');
  });

  it('links to the privacy policy and uses a centered icon for the close action', () => {
    component.open = true;
    fixture.detectChanges();

    const privacyPolicyLink = fixture.nativeElement.querySelector(
      'a[href="/privacy-policy"]'
    ) as HTMLAnchorElement;
    const closeButton = fixture.nativeElement.querySelector(
      '.close-button'
    ) as HTMLButtonElement;

    expect(privacyPolicyLink.textContent?.trim()).toBe('Privacy Policy');
    expect(closeButton.querySelector('svg.close-icon')).toBeTruthy();
    expect(closeButton.textContent?.trim()).toBe('');
  });

  describe('spec 014 redesign', () => {
    const el = () => fixture.nativeElement as HTMLElement;

    function openDialog(): HTMLElement {
      component.open = true;
      fixture.detectChanges();
      return el().querySelector('[role="dialog"]') as HTMLElement;
    }

    it('shows a compact notice that mentions session recordings', () => {
      const notice = el().querySelector('.analytics-notice') as HTMLElement;
      expect(notice).toBeTruthy();
      expect(notice.textContent).toContain('session recordings');
      expect(notice.getAttribute('aria-describedby')).toBe('analytics-notice-body');
    });

    it('shows the U.S. default notice wording with keep/disable actions', () => {
      state.next('enabled');
      fixture.detectChanges();
      const text = el().querySelector('.analytics-notice')?.textContent ?? '';
      expect(text).toContain('Privacy-restricted analytics');
      expect(text).toContain('Keep enabled');
      expect(text).toContain('Disable analytics');
    });

    it('opens the preferences dialog from the notice link', () => {
      const link = Array.from(el().querySelectorAll('.analytics-notice button'))
        .find((button) => button.textContent?.trim() === 'Preferences') as HTMLButtonElement;
      link.click();
      fixture.detectChanges();
      expect(el().querySelector('[role="dialog"]')).toBeTruthy();
      expect(el().querySelector('.analytics-notice')).toBeNull();
    });

    it('uses a single labelled switch that reflects and changes the choice', () => {
      const dialog = openDialog();
      const toggle = dialog.querySelector('[role="switch"]') as HTMLButtonElement;
      expect(toggle.getAttribute('aria-checked')).toBe('false');
      expect(toggle.getAttribute('aria-labelledby')).toBe('analytics-switch-label');

      toggle.click();
      expect(preference.setChoice).toHaveBeenCalledWith('enabled');

      preference.getChoice.and.returnValue('enabled');
      changes.next();
      fixture.detectChanges();
      expect(toggle.getAttribute('aria-checked')).toBe('true');
      expect(dialog.querySelector('.status-pill')?.textContent?.trim()).toBe('On');

      toggle.click();
      expect(preference.setChoice).toHaveBeenCalledWith('disabled');
    });

    it('treats the U.S. default as on until the visitor chooses', () => {
      state.next('enabled');
      expect(component.analyticsOn).toBeTrue();
      preference.getChoice.and.returnValue('disabled');
      changes.next();
      expect(component.analyticsOn).toBeFalse();
    });

    it('disables the switch and shows it off under Global Privacy Control', () => {
      preference.browserGpcEnabled.and.returnValue(true);
      fixture = TestBed.createComponent(AnalyticsPreferencesComponent);
      component = fixture.componentInstance;
      const dialog = openDialog();
      const toggle = dialog.querySelector('[role="switch"]') as HTMLButtonElement;
      expect(toggle.disabled).toBeTrue();
      expect(toggle.getAttribute('aria-checked')).toBe('false');
    });

    it('lists what is measured, including recordings with typed text hidden', () => {
      const dialog = openDialog();
      const items = Array.from(dialog.querySelectorAll('.measured-list li')).map((li) => li.textContent?.trim());
      expect(items).toEqual([
        'Pages visited and clicks',
        'Session recordings, with anything you type hidden',
        'Optional short surveys',
        'Website errors',
      ]);
      expect(dialog.textContent).toContain('PostHog');
      expect(dialog.textContent).not.toContain('Google Signals');
    });

    it('keeps the staff-browser option collapsed and secondary', () => {
      const dialog = openDialog();
      const staff = dialog.querySelector('details.staff-card') as HTMLDetailsElement;
      expect(staff).toBeTruthy();
      expect(staff.open).toBeFalse();
    });

    it('closes on Escape and emits closed', () => {
      const closed = jasmine.createSpy('closed');
      component.closed.subscribe(closed);
      const dialog = openDialog();
      dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(closed).toHaveBeenCalled();
      expect(component.open).toBeFalse();
    });

    it('wraps Tab focus inside the dialog', () => {
      const dialog = openDialog();
      document.body.appendChild(fixture.nativeElement);
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), summary')
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      last.focus();
      const forward = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
      component.trapFocus(forward);
      expect(document.activeElement).toBe(first);
      expect(forward.defaultPrevented).toBeTrue();

      const backward = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true });
      component.trapFocus(backward);
      expect(document.activeElement).toBe(last);
      fixture.nativeElement.remove();
    });
  });
});
