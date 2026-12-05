import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EMAIL_CONFIG } from './email-config.token';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
  styleUrl: './app.sass',
})
export class App implements AfterViewInit, OnDestroy {
  @ViewChild('pageRoot', { static: true }) private pageRoot!: ElementRef<HTMLElement>;
  private readonly emailConfig = inject(EMAIL_CONFIG);

  protected readonly menuOpen = signal(false);
  protected readonly sending = signal(false);
  protected readonly formStatus = signal<'idle' | 'success' | 'error'>('idle');
  protected readonly formMessage = signal('');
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
  protected readonly skillGroups = [
    {
      name: 'Languages',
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
      name: 'Frontend',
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
      name: 'Backend',
      skills: [
        { name: 'Symfony', asset: 'symfony' },
        { name: 'Django', asset: 'django' },
      ],
    },
    {
      name: 'Data & Scientific Computing',
      skills: [
        { name: 'NumPy', asset: 'numpy' },
        { name: 'Pandas', asset: 'pandas' },
        { name: 'Matplotlib', asset: 'matplotlib' },
        { name: 'Pygame', asset: '' },
      ],
    },
    {
      name: 'Embedded Systems',
      skills: [{ name: 'Arduino', asset: 'arduino' }],
    },
    {
      name: 'Tools',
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
  protected readonly projectSlots = [1, 2, 3];

  private animationContext?: gsap.Context;
  private motionQuery?: gsap.MatchMedia;

  ngAfterViewInit(): void {
    if (typeof window.matchMedia !== 'function') {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    this.animationContext = gsap.context(() => {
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

          if (reduceMotion) {
            return;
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

          if (!isMobile) {
            gsap.to('.scene-orbit-wide', {
              rotation: 360,
              duration: 100,
              repeat: -1,
              ease: 'none',
            });
            gsap.to('.scene-orbit-tall', {
              rotation: -360,
              duration: 145,
              repeat: -1,
              ease: 'none',
            });
            gsap.to('[data-portrait]', {
              y: -7,
              rotateY: 2,
              duration: 5,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
            });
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

          if (!isMobile) {
            gsap.to('[data-float]', {
              y: -8,
              duration: 3.2,
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
              stagger: 0.35,
            });
          }
        },
      );
    }, this.pageRoot.nativeElement);
  }

  ngOnDestroy(): void {
    this.motionQuery?.revert();
    this.animationContext?.revert();
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected async sendMessage(): Promise<void> {
    if (this.sending()) {
      return;
    }

    this.formStatus.set('idle');
    this.formMessage.set('');
    this.contactForm.markAllAsTouched();

    if (this.contactForm.invalid) {
      this.formStatus.set('error');
      this.formMessage.set('Vérifie les champs indiqués avant d’envoyer ton message.');
      return;
    }

    const formValue = this.contactForm.getRawValue();
    if (formValue.website.trim()) {
      this.formStatus.set('error');
      this.formMessage.set('Le message n’a pas pu être envoyé.');
      return;
    }

    if (!this.emailConfigured()) {
      this.formStatus.set('error');
      this.formMessage.set('Le service de contact n’est pas encore configuré. Écris-moi directement par email.');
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
            to_email: 'xiamali@gmail.com',
          },
        }),
      });

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(`EmailJS responded with ${response.status}: ${detail}`);
      }

      this.formStatus.set('success');
      this.contactForm.reset();
    } catch (error) {
      console.error('Contact form submission failed:', error);
      this.formStatus.set('error');
      this.formMessage.set(
        'Le message n’a pas pu être envoyé. Réessaie plus tard ou contacte-moi directement par email.',
      );
    } finally {
      this.sending.set(false);
    }
  }
}
