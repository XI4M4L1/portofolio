import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    localStorage.removeItem('portfolio-language');
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the portfolio and portrait', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('XIAMALI');
    expect(compiled.querySelector('.hero-role')?.textContent)
      .toContain('DÉVELOPPEUR CRÉATIF');
    expect(compiled.querySelector<HTMLImageElement>('.portrait-frame img')?.getAttribute('src'))
      .toBe('/images/head-cutout.png');
    expect(compiled.querySelector('#skills')).toBeTruthy();
    expect(compiled.querySelector('#projects')).toBeTruthy();
    expect(compiled.querySelector('#contact')).toBeTruthy();
    expect(compiled.querySelectorAll('.skill-card')).toHaveLength(6);
    expect(compiled.querySelectorAll('.skill-item')).toHaveLength(22);
    expect(compiled.querySelector('#projects-title')?.textContent).toContain('Projets');
    expect(compiled.querySelectorAll('.project-card')).toHaveLength(2);
    expect(compiled.querySelector('.project-card h3')?.textContent).toContain('AutoLoc');
    expect(compiled.querySelector<HTMLImageElement>('.project-preview img')?.getAttribute('src'))
      .toBe('/images/projects/autoloc-hero.webp');
    expect(compiled.querySelector<HTMLAnchorElement>('.project-repo')?.getAttribute('href'))
      .toBe('https://github.com/XI4M4L1/AutoLoc');
    expect(compiled.querySelector('.project-card-upcoming h3')?.textContent).toContain('Geek-Sport');
    expect(compiled.querySelector('.project-status')?.textContent).toContain('En développement');
    expect(compiled.querySelectorAll('.contact-card')).toHaveLength(6);
    expect(compiled.querySelectorAll('a[download]')).toHaveLength(2);
    expect(compiled.querySelector<HTMLAnchorElement>('.hero-actions a[download]')?.getAttribute('href'))
      .toBe('/CV/CV%20%E2%80%94%20XIA%20MALI%20.pdf');
    expect(compiled.querySelector('.main-nav a[aria-current="location"]')?.getAttribute('href'))
      .toBe('#home');
    expect(compiled.querySelector('app-immersive-scene canvas')).toBeTruthy();
    expect(compiled.querySelector('.custom-cursor svg')).toBeTruthy();
    expect(compiled.querySelector<HTMLAnchorElement>('[href="tel:+261340438657"]')).toBeTruthy();
    expect(compiled.querySelector('.scene-backdrop')).toBeTruthy();
  });

  it('should switch languages and restore the saved choice', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(document.documentElement.lang).toBe('fr');
    expect(compiled.querySelector('#about-title')?.textContent).toContain('Curieux par nature');

    compiled.querySelector<HTMLButtonElement>('.language-switch button:last-child')?.click();
    fixture.detectChanges();

    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toContain('Creative Developer');
    expect(compiled.querySelector('#about-title')?.textContent).toContain('Curious by nature');
    expect(compiled.querySelector('.contact-form label')?.textContent).toContain('Name');
    expect(localStorage.getItem('portfolio-language')).toBe('en');

    fixture.destroy();
    const restoredFixture = TestBed.createComponent(App);
    await restoredFixture.whenStable();
    expect((restoredFixture.nativeElement as HTMLElement).querySelector('#projects-title')?.textContent)
      .toContain('Projects');
    restoredFixture.destroy();
  });

  it('should keep contact sending disabled until EmailJS is configured', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector<HTMLButtonElement>('.contact-form button')?.disabled).toBe(true);
    expect(compiled.querySelector('.form-notice')?.textContent).toContain('EmailJS');
  });

  it('should report invalid contact fields accessibly', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const form = fixture.nativeElement.querySelector('.contact-form') as HTMLFormElement;

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Vérifie les champs');
    expect(fixture.nativeElement.querySelector('#contact-name')?.getAttribute('aria-invalid'))
      .toBe('true');
  });

  it('should toggle the mobile navigation', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const button = fixture.nativeElement.querySelector('.menu-toggle') as HTMLButtonElement;

    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.nativeElement.querySelector('.main-nav')?.classList.contains('is-open')).toBe(true);
  });
});
