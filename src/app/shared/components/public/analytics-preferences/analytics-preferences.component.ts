import { CommonModule } from '@angular/common';
import {
  AfterViewChecked,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AnalyticsPreferenceService } from '../../../../core/analytics/analytics-preference.service';
import { AnalyticsRuntimeState } from '../../../../core/analytics/analytics.models';
import { WebsiteAnalyticsService } from '../../../../core/analytics/website-analytics.service';

@Component({
  selector: 'app-analytics-preferences',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './analytics-preferences.component.html',
  styleUrl: './analytics-preferences.component.scss',
})
export class AnalyticsPreferencesComponent implements AfterViewChecked, OnDestroy {
  private readonly preferences = inject(AnalyticsPreferenceService);
  private readonly analytics = inject(WebsiteAnalyticsService);
  private readonly subscriptions = new Subscription();
  private restoreFocusTo: HTMLElement | null = null;
  private focusDialog = false;

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @ViewChild('dialogPanel') dialogPanel?: ElementRef<HTMLElement>;

  state: AnalyticsRuntimeState = this.analytics.state;
  choice = this.preferences.getChoice();
  internalBrowser = this.preferences.isInternalBrowser();
  readonly gpcEnabled = this.preferences.browserGpcEnabled();
  storageError = false;

  constructor() {
    this.subscriptions.add(
      this.analytics.state$.subscribe((state) => {
        this.state = state;
      })
    );
    this.subscriptions.add(
      this.preferences.changes$.subscribe(() => {
        this.choice = this.preferences.getChoice();
        this.internalBrowser = this.preferences.isInternalBrowser();
      })
    );
  }

  get showInitialNotice(): boolean {
    return !this.open && !this.choice && !this.internalBrowser && !this.gpcEnabled &&
      (this.state === 'enabled' || this.state === 'awaiting_opt_in');
  }

  get requiresOptIn(): boolean {
    return this.state === 'awaiting_opt_in';
  }

  /** Switch state: an explicit choice wins; otherwise on only when the U.S. default is measuring. */
  get analyticsOn(): boolean {
    if (this.gpcEnabled || this.internalBrowser) {
      return false;
    }
    return this.choice ? this.choice === 'enabled' : this.state === 'enabled';
  }

  ngAfterViewChecked(): void {
    if (this.open && !this.focusDialog) {
      this.restoreFocusTo = document.activeElement as HTMLElement | null;
      this.focusDialog = true;
      queueMicrotask(() => this.dialogPanel?.nativeElement.focus());
    } else if (!this.open) {
      this.focusDialog = false;
    }
  }

  enable(): void {
    this.storageError = !this.preferences.setChoice('enabled');
  }

  disable(): void {
    this.storageError = !this.preferences.setChoice('disabled');
  }

  setInternalBrowser(excluded: boolean): void {
    this.storageError = !this.preferences.setInternalBrowser(excluded);
  }

  /** Opens the dialog from the first-visit notice. */
  showPreferences(): void {
    this.open = true;
  }

  close(): void {
    this.open = false;
    this.closed.emit();
    queueMicrotask(() => this.restoreFocusTo?.focus());
  }

  /** Keeps Tab / Shift+Tab focus inside the open dialog. */
  trapFocus(event: Event): void {
    const panel = this.dialogPanel?.nativeElement;
    if (!panel || !(event instanceof KeyboardEvent)) {
      return;
    }
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => element.offsetParent !== null || element === document.activeElement);
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }
}
