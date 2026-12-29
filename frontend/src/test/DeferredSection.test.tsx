import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { DeferredSection } from '../components/common/DeferredSection';

describe('DeferredSection', () => {
  let originalIO: typeof IntersectionObserver;
  let observerCallback: IntersectionObserverCallback | null = null;
  let observedElements: Element[] = [];
  let disconnected = false;

  beforeEach(() => {
    originalIO = window.IntersectionObserver;
    observerCallback = null;
    observedElements = [];
    disconnected = false;
    window.location.hash = '';

    class ControllableIntersectionObserver implements IntersectionObserver {
      readonly root: Element | Document | null = null;
      readonly rootMargin: string;
      readonly thresholds: ReadonlyArray<number> = [];

      constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        observerCallback = cb;
        this.rootMargin = options?.rootMargin ?? '';
      }

      observe(target: Element) {
        observedElements.push(target);
      }

      unobserve() {}

      disconnect() {
        disconnected = true;
      }

      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }

    window.IntersectionObserver = ControllableIntersectionObserver;
    globalThis.IntersectionObserver = ControllableIntersectionObserver;
  });

  afterEach(() => {
    window.IntersectionObserver = originalIO;
    globalThis.IntersectionObserver = originalIO;
    window.location.hash = '';
  });

  it('defers rendering children until the section enters the viewport while preserving anchor id', () => {
    const { container } = render(
      <DeferredSection id="projects" minHeight={600}>
        <section id="projects">Heavy Projects Grid</section>
      </DeferredSection>
    );

    // Not rendered yet
    expect(screen.queryByText('Heavy Projects Grid')).toBeNull();

    // Placeholder preserves #projects anchor target so smooth scroll links work
    const placeholder = container.querySelector('#projects');
    expect(placeholder).not.toBeNull();
    expect(observedElements.length).toBe(1);

    // Simulate scrolling into view
    act(() => {
      observerCallback?.(
        [{ isIntersecting: true, target: observedElements[0] } as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
    });

    // Content mounts, observer disconnects, and no duplicate #projects id exists
    expect(screen.getByText('Heavy Projects Grid')).toBeDefined();
    expect(disconnected).toBe(true);
    expect(container.querySelectorAll('#projects')).toHaveLength(1);
  });

  it('mounts immediately when URL hash matches the section id', () => {
    window.location.hash = '#contact';

    render(
      <DeferredSection id="contact" minHeight={500}>
        <section id="contact">Contact Form</section>
      </DeferredSection>
    );

    expect(screen.getByText('Contact Form')).toBeDefined();
  });
});
