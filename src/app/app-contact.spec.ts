import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import { EMAIL_CONFIG } from './email-config.token';

describe('App contact form', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        {
          provide: EMAIL_CONFIG,
          useValue: {
            serviceId: 'service_test',
            templateId: 'template_test',
            publicKey: 'public_test',
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('sends the validated message through EmailJS and reports success', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    fillContactForm(root);
    root.querySelector('form')?.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fetchMock).toHaveBeenCalledOnce();
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const payload = JSON.parse(String(request.body)) as {
      service_id: string;
      template_id: string;
      user_id: string;
      template_params: Record<string, string>;
    };
    expect(payload).toMatchObject({
      service_id: 'service_test',
      template_id: 'template_test',
      user_id: 'public_test',
      template_params: {
        from_name: 'Xiamali Test',
        reply_to: 'sender@example.com',
        subject: 'Portfolio contact',
        message: 'Bonjour, ceci est un message de test.',
        to_email: 'xiamali@gmail.com',
      },
    });
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Message envoyé');
  });

  it('does not send a filled honeypot and reports a clear error', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    fillContactForm(root);
    const honeypot = root.querySelector('[formControlName="website"]') as HTMLInputElement;
    honeypot.value = 'spam';
    honeypot.dispatchEvent(new Event('input', { bubbles: true }));
    root.querySelector('form')?.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('n’a pas pu être envoyé');
  });

  it('reports EmailJS failures without showing a success state', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        text: async () => 'service unavailable',
      }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    fillContactForm(root);
    root.querySelector('form')?.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.querySelector('[role="alert"]')?.textContent).toContain('n’a pas pu être envoyé');
    expect(root.querySelector('.form-success')).toBeNull();
  });
});

function fillContactForm(root: HTMLElement): void {
  const values = {
    name: 'Xiamali Test',
    email: 'sender@example.com',
    subject: 'Portfolio contact',
    message: 'Bonjour, ceci est un message de test.',
  };

  for (const [field, value] of Object.entries(values)) {
    const input = root.querySelector(`[formControlName="${field}"]`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
