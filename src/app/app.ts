import {
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  inject,
  NgZone,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EMAIL_CONFIG } from './email-config.token';
import { ImmersiveScene } from './immersive-scene';
import { Language, translations } from './translations';

type ContactMessageKey = keyof typeof translations.fr.contact.messages;

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, ImmersiveScene],
  templateUrl: './app.html',
  styleUrl: './app.sass',
})
export class App implements AfterViewInit, OnDestroy {
  @ViewChild('pageRoot', { static: true }) private pageRoot!: ElementRef<HTMLElement>;
  @ViewChild('codeCursor', { static: true }) private codeCursor!: ElementRef<HTMLElement>;
  private readonly emailConfig = inject(EMAIL_CONFIG);
  private readonly zone = inject(NgZone);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly menuOpen = signal(false);
  protected readonly language = signal<Language>(this.readSavedLanguage());
  protected readonly t = computed(() => translations[this.language()]);
  protected readonly activeSection = signal('home');
  protected readonly sending = signal(false);
  protected readonly formStatus = signal<'idle' | 'success' | 'error'>('idle');
  private readonly formMessageKey = signal<ContactMessageKey | null>(null);
  protected readonly formMessage = computed(() => {
    const key = this.formMessageKey();
    return key ? this.t().contact.messages[key] : '';
  });
  protected readonly emailConfigured = signal(
    Boolean(this.emailConfig.serviceId && this.emailConfig.templateId && this.emailConfig.publicKey),
  );
  protected readonly contactForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.minLength(2),
        Validators.maxLength(100),
      ],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
    subject: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.minLength(3),
        Validators.maxLength(160),
      ],
    }),
    message: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.minLength(10),
        Validators.maxLength(4000),
      ],
    }),
    website: new FormControl('', { nonNullable: true }),
  });
  protected readonly skillGroups: {
    category: keyof typeof translations.fr.skills.categories;
    skills: { name: string; asset: string }[];
  }[] = [
    {
      category: 'languages',
      skills: [
        { name: 'JavaScript', asset: 'javascript' },
        { name: 'TypeScript', asset: 'typescript' },
        { name: 'C', asset: 'c' },
        { name: 'C++', asset: 'cplusplus' },
        { name: 'Python', asset: 'python' },
        { name: 'PHP', asset: 'php' },
      ],
    },
    {
      category: 'frontend',
      skills: [
        { name: 'HTML5', asset: 'html5' },
        { name: 'CSS3', asset: 'css3' },
        { name: 'Sass', asset: 'sass' },
        { name: 'Angular', asset: 'angular' },
        { name: 'React', asset: 'react' },
        { name: 'Bootstrap', asset: 'bootstrap' },
      ],
    },
    {
      category: 'backend',
      skills: [
        { name: 'Symfony', asset: 'symfony' },
        { name: 'Django', asset: 'django' },
      ],
    },
    {
      category: 'data',
      skills: [
        { name: 'NumPy', asset: 'numpy' },
        { name: 'Pandas', asset: 'pandas' },
        { name: 'Matplotlib', asset: 'matplotlib' },
        { name: 'Pygame', asset: '' },
      ],
    },
    {
      category: 'embedded',
      skills: [{ name: 'Arduino', asset: 'arduino' }],
    },
    {
      category: 'tools',
      skills: [
        { name: 'Git', asset: 'git' },
        { name: 'GitHub', asset: 'github' },
        { name: 'Linux', asset: 'linux' },
      ],
    },
  ];
  protected readonly sceneParticles = Array.from({ length: 20 }, (_, index) => ({
    x: (index * 47 + 7) % 96,
    y: (index * 61 + 13) % 94,
    z: (index % 6) * 14,
  }));
  private animationContext?: gsap.Context;
  private motionQuery?: gsap.MatchMedia;
  private ambientTweens: gsap.core.Tween[] = [];
  private readonly onVisibilityChange = (): void => {
    this.ambientTweens.forEach((tween) => {
      if (document.hidden) {
        tween.pause();
      } else {
        tween.resume();
      }
    });
  };

  constructor() {
    this.updateDocumentLanguage(this.language());
  }

  ngAfterViewInit(): void {
    if (typeof window.matchMedia !== 'function') {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.animationContext = gsap.context(() => {
      const sectionIds = ['home', 'about', 'skills', 'projects', 'contact'];
      sectionIds.forEach((id) => {
        const section = this.pageRoot.nativeElement.querySelector<HTMLElement>(`#${id}`);
        if (!section) {
          return;
        }

        ScrollTrigger.create({
          trigger: section,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => this.activeSection.set(id),
          onEnterBack: () => this.activeSection.set(id),
        });
      });

      this.motionQuery = gsap.matchMedia();
      this.motionQuery.add(
        {
          isDesktop: '(min-width: 681px)',
          isMobile: '(max-width: 680px)',
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        ({ conditions }) => {
          const { isMobile, reduceMotion } = conditions as {
            isDesktop: boolean;
            isMobile: boolean;
            reduceMotion: boolean;
          };
          const cleanups: (() => void)[] = [];
          this.ambientTweens = [];

          if (reduceMotion) {
            return () => {
              this.ambientTweens = [];
            };
          }

          gsap.to('[data-scene-world]', {
            rotateX: -14,
            rotateY: 22,
            rotateZ: 8,
            scale: 0.9,
            ease: 'none',
            scrollTrigger: {
              trigger: this.pageRoot.nativeElement,
              start: 'top top',
              end: 'bottom bottom',
              scrub: isMobile ? 2 : 1.2,
            },
          });

          gsap.to('.scene-core', {
            x: isMobile ? 48 : 150,
            y: isMobile ? -30 : -90,
            scale: 1.35,
            ease: 'none',
            scrollTrigger: {
              trigger: this.pageRoot.nativeElement,
              start: 'top top',
              end: 'bottom bottom',
              scrub: isMobile ? 2 : 1.2,
            },
          });

          if (!isMobile) {
            this.ambientTweens.push(gsap.to('.scene-orbit-wide', {
              rotation: 360,
              duration: 100,
              repeat: -1,
              ease: 'none',
            }));
            this.ambientTweens.push(gsap.to('.scene-orbit-tall', {
              rotation: -360,
              duration: 145,
              repeat: -1,
              ease: 'none',
            }));
            this.ambientTweens.push(gsap.to('[data-portrait]', {
              y: -7,
              rotateY: 2,
              duration: 5,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
            }));
            this.ambientTweens.push(gsap.to('.scene-shard-one', {
              rotationY: 360,
              rotationX: 180,
              duration: 48,
              repeat: -1,
              ease: 'none',
            }));
            this.ambientTweens.push(gsap.to('.scene-shard-two', {
              rotationY: -360,
              rotationZ: 180,
              duration: 62,
              repeat: -1,
              ease: 'none',
            }));
          }

          gsap.from('[data-intro]', {
            autoAlpha: 0,
            y: 22,
            duration: isMobile ? 0.55 : 0.8,
            stagger: isMobile ? 0.06 : 0.1,
            ease: 'power3.out',
            delay: 0.12,
          });

          gsap.from('[data-portrait]', {
            autoAlpha: 0,
            scale: 0.96,
            duration: isMobile ? 0.75 : 1.1,
            ease: 'power2.out',
            delay: 0.28,
          });

          gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
            gsap.from(element, {
              autoAlpha: 0,
              y: isMobile ? 16 : 28,
              duration: isMobile ? 0.55 : 0.75,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: element,
                start: 'top 88%',
                once: true,
              },
            });
          });

          gsap.from('.skill-item', {
            autoAlpha: 0,
            y: 8,
            duration: 0.4,
            stagger: 0.025,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.skills-grid',
              start: 'top 82%',
              once: true,
            },
          });

          if (!isMobile) {
            this.ambientTweens.push(gsap.to('[data-float]', {
              y: -8,
              duration: 3.2,
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
              stagger: 0.35,
            }));
          }

          if (!isMobile && window.matchMedia('(pointer: fine)').matches) {
            const pageRoot = this.pageRoot.nativeElement;
            const shard = pageRoot.querySelector<HTMLElement>('.scene-shard-one');
            const cursor = this.codeCursor.nativeElement;
            gsap.set(cursor, {
              xPercent: -50,
              yPercent: -50,
              autoAlpha: 0,
              scaleX: 0.75,
              scaleY: 0.75,
            });
            const cursorX = gsap.quickTo(cursor, 'x', { duration: 0.22, ease: 'power3.out' });
            const cursorY = gsap.quickTo(cursor, 'y', { duration: 0.22, ease: 'power3.out' });
            const cursorScaleX = gsap.quickTo(cursor, 'scaleX', {
              duration: 0.24,
              ease: 'power3.out',
            });
            const cursorScaleY = gsap.quickTo(cursor, 'scaleY', {
              duration: 0.24,
              ease: 'power3.out',
            });
            const cursorIcon = cursor.querySelector<SVGElement>('svg');
            const iconRotation = cursorIcon
              ? gsap.quickTo(cursorIcon, 'rotation', { duration: 0.3, ease: 'power3.out' })
              : undefined;
            let cursorVisible = false;
            let cursorInteractive = false;

            const onCursorMove = (event: PointerEvent) => {
              if (event.pointerType === 'touch') {
                return;
              }
              if (!cursorVisible) {
                cursorVisible = true;
                gsap.to(cursor, { autoAlpha: 1, duration: 0.2 });
                const scale = cursorInteractive ? 1.32 : 1;
                cursorScaleX(scale);
                cursorScaleY(scale);
              }
              cursorX(event.clientX);
              cursorY(event.clientY);
              iconRotation?.(gsap.utils.clamp(-14, 14, (event.movementX - event.movementY) * 0.35));
            };
            const setCursorInteractive = (interactive: boolean) => {
              if (interactive === cursorInteractive) {
                return;
              }
              cursorInteractive = interactive;
              cursor.classList.toggle('is-interactive', interactive);
              const scale = interactive ? 1.32 : 1;
              cursorScaleX(scale);
              cursorScaleY(scale);
            };
            const onCursorOver = (event: PointerEvent) => {
              const target = event.target;
              setCursorInteractive(
                target instanceof Element &&
                  Boolean(target.closest('a, button, input, textarea, .skill-item, .project-card')),
              );
            };
            const onCursorOut = (event: PointerEvent) => {
              const nextTarget = event.relatedTarget;
              setCursorInteractive(
                nextTarget instanceof Element &&
                  Boolean(nextTarget.closest('a, button, input, textarea, .skill-item, .project-card')),
              );
            };
            const onWindowBlur = () => {
              cursorVisible = false;
              gsap.to(cursor, { autoAlpha: 0, duration: 0.2 });
            };

            this.zone.runOutsideAngular(() => {
              window.addEventListener('pointermove', onCursorMove, { passive: true });
              window.addEventListener('pointerover', onCursorOver, { passive: true });
              window.addEventListener('pointerout', onCursorOut, { passive: true });
              window.addEventListener('pointerleave', onWindowBlur);
              window.addEventListener('blur', onWindowBlur);
            });
            cleanups.push(() => {
              window.removeEventListener('pointermove', onCursorMove);
              window.removeEventListener('pointerover', onCursorOver);
              window.removeEventListener('pointerout', onCursorOut);
              window.removeEventListener('pointerleave', onWindowBlur);
              window.removeEventListener('blur', onWindowBlur);
            });

            const heroVisual = pageRoot.querySelector<HTMLElement>('.hero-visual');
            const portraitStage = pageRoot.querySelector<HTMLElement>('.portrait-stage');
            const orbit = pageRoot.querySelector<HTMLElement>('.orbit-outer');
            if (heroVisual && portraitStage && orbit) {
              const rotateX = gsap.quickTo(portraitStage, 'rotationX', {
                duration: 0.7,
                ease: 'power3.out',
              });
              const rotateY = gsap.quickTo(portraitStage, 'rotationY', {
                duration: 0.7,
                ease: 'power3.out',
              });
              const orbitX = gsap.quickTo(orbit, 'x', { duration: 0.9, ease: 'power2.out' });
              const orbitY = gsap.quickTo(orbit, 'y', { duration: 0.9, ease: 'power2.out' });
              const onPortraitMove = (event: PointerEvent) => {
                const bounds = heroVisual.getBoundingClientRect();
                const x = (event.clientX - bounds.left) / bounds.width - 0.5;
                const y = (event.clientY - bounds.top) / bounds.height - 0.5;
                rotateX(-y * 9);
                rotateY(x * 12);
                orbitX(x * -18);
                orbitY(y * -12);
              };
              const onPortraitLeave = () => {
                rotateX(0);
                rotateY(0);
                orbitX(0);
                orbitY(0);
              };

              this.zone.runOutsideAngular(() => {
                heroVisual.addEventListener('pointermove', onPortraitMove, { passive: true });
                heroVisual.addEventListener('pointerleave', onPortraitLeave);
              });
              cleanups.push(() => {
                heroVisual.removeEventListener('pointermove', onPortraitMove);
                heroVisual.removeEventListener('pointerleave', onPortraitLeave);
              });
            }

            if (shard) {
              const moveX = gsap.quickTo(shard, 'x', { duration: 0.6, ease: 'power2.out' });
              const moveY = gsap.quickTo(shard, 'y', { duration: 0.6, ease: 'power2.out' });
              const onPagePointerMove = (event: PointerEvent) => {
                moveX((event.clientX / window.innerWidth - 0.5) * 28);
                moveY((event.clientY / window.innerHeight - 0.5) * 28);
              };
              const onPagePointerLeave = () => {
                moveX(0);
                moveY(0);
              };

              this.zone.runOutsideAngular(() => {
                pageRoot.addEventListener('pointermove', onPagePointerMove);
                pageRoot.addEventListener('pointerleave', onPagePointerLeave);
              });
              cleanups.push(() => {
                pageRoot.removeEventListener('pointermove', onPagePointerMove);
                pageRoot.removeEventListener('pointerleave', onPagePointerLeave);
              });
            }

            this.pageRoot.nativeElement.querySelectorAll<HTMLElement>('.button').forEach((button) => {
              const moveX = gsap.quickTo(button, 'x', { duration: 0.25, ease: 'power3.out' });
              const moveY = gsap.quickTo(button, 'y', { duration: 0.25, ease: 'power3.out' });
              const onPointerMove = (event: PointerEvent) => {
                const bounds = button.getBoundingClientRect();
                moveX((event.clientX - bounds.left - bounds.width / 2) * 0.12);
                moveY((event.clientY - bounds.top - bounds.height / 2) * 0.12);
              };
              const onPointerLeave = () => {
                moveX(0);
                moveY(0);
              };

              button.addEventListener('pointermove', onPointerMove);
              button.addEventListener('pointerleave', onPointerLeave);
              cleanups.push(() => {
                button.removeEventListener('pointermove', onPointerMove);
                button.removeEventListener('pointerleave', onPointerLeave);
              });
            });

          }

          return () => {
            cleanups.forEach((cleanup) => cleanup());
            this.ambientTweens = [];
          };
        },
      );
    }, this.pageRoot.nativeElement);
  }

  ngOnDestroy(): void {
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.motionQuery?.revert();
    this.animationContext?.revert();
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected setLanguage(language: Language): void {
    if (this.language() === language) {
      return;
    }

    this.language.set(language);
    this.updateDocumentLanguage(language);

    const main = this.pageRoot.nativeElement.querySelector<HTMLElement>('main');
    if (main && typeof window.matchMedia === 'function' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(
        main,
        { autoAlpha: 0.9 },
        { autoAlpha: 1, duration: 0.22, ease: 'power1.out' },
      );
    }

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      this.document.defaultView?.localStorage.setItem('portfolio-language', language);
    } catch (error) {
      console.warn('Could not save the selected language:', error);
    }
  }

  protected async sendMessage(): Promise<void> {
    if (this.sending()) {
      return;
    }

    this.formStatus.set('idle');
    this.formMessageKey.set(null);
    this.contactForm.markAllAsTouched();

    if (this.contactForm.invalid) {
      this.formStatus.set('error');
      this.formMessageKey.set('invalid');
      return;
    }

    const formValue = this.contactForm.getRawValue();
    if (formValue.website.trim()) {
      this.formStatus.set('error');
      this.formMessageKey.set('honeypot');
      return;
    }

    if (!this.emailConfigured()) {
      this.formStatus.set('error');
      this.formMessageKey.set('unconfigured');
      return;
    }

    this.sending.set(true);
    try {
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({
          service_id: this.emailConfig.serviceId,
          template_id: this.emailConfig.templateId,
          user_id: this.emailConfig.publicKey,
          template_params: {
            from_name: formValue.name.trim(),
            reply_to: formValue.email.trim(),
            subject: formValue.subject.trim(),
            message: formValue.message.trim(),
            to_email: 'xi4m4l1@gmail.com',
          },
        }),
      });

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(`EmailJS responded with ${response.status}: ${detail}`);
      }

      this.formStatus.set('success');
      this.formMessageKey.set(null);
      this.contactForm.reset();
    } catch (error) {
      console.error('Contact form submission failed:', error);
      this.formStatus.set('error');
      this.formMessageKey.set('failed');
    } finally {
      this.sending.set(false);
    }
  }

  private readSavedLanguage(): Language {
    if (!isPlatformBrowser(this.platformId)) {
      return 'fr';
    }

    try {
      const savedLanguage = this.document.defaultView?.localStorage.getItem('portfolio-language');
      return savedLanguage === 'en' || savedLanguage === 'fr' ? savedLanguage : 'fr';
    } catch (error) {
      console.warn('Could not restore the saved language:', error);
      return 'fr';
    }
  }

  private updateDocumentLanguage(language: Language): void {
    this.document.documentElement.lang = language;
    this.document.title = translations[language].meta.title;
    const description = this.document.querySelector<HTMLMetaElement>('meta[name="description"]');
    description?.setAttribute('content', translations[language].meta.description);
  }
}
