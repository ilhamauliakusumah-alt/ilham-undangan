import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

type HeadingTag = 'h1' | 'h2' | 'h3';

export function useRevealOnce<T extends HTMLElement>(initialVisible = false) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(initialVisible);

  useEffect(() => {
    if (visible) {
      return;
    }
    const element = ref.current;
    if (!element) {
      return;
    }

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: '0px 0px -6% 0px',
        threshold: 0.1,
      },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);

  return { ref, visible };
}

function delayStyle(delayMs: number): CSSProperties {
  return { '--delay': `${delayMs}ms` } as CSSProperties;
}

interface RevealProps {
  children: ReactNode;
  delayMs?: number;
  className?: string;
  initialVisible?: boolean;
}

export function Reveal({
  children,
  delayMs = 0,
  className = '',
  initialVisible = false,
}: RevealProps) {
  const { ref, visible } = useRevealOnce<HTMLDivElement>(initialVisible);

  return (
    <div
      ref={ref}
      style={delayStyle(delayMs)}
      data-revealed={visible ? 'true' : 'false'}
      className={`reveal-block ${visible ? 'is-visible' : ''} ${className}`.trim()}
    >
      {children}
    </div>
  );
}

interface RevealHeadingProps {
  as?: HeadingTag;
  id?: string;
  delayMs?: number;
  initialVisible?: boolean;
  className?: string;
  children: ReactNode;
}

export function RevealHeading({
  as: Tag = 'h2',
  id,
  delayMs = 0,
  initialVisible = false,
  className = '',
  children,
}: RevealHeadingProps) {
  const { ref, visible } = useRevealOnce<HTMLHeadingElement>(initialVisible);

  return (
    <Tag
      ref={ref}
      id={id}
      data-revealed={visible ? 'true' : 'false'}
      className={`reveal-mask ${visible ? 'is-visible' : ''} ${className}`.trim()}
    >
      <span className="reveal-mask-inner" style={delayStyle(delayMs)}>
        {children}
      </span>
    </Tag>
  );
}

interface DrawLineProps {
  origin?: 'left' | 'center';
  delayMs?: number;
  className?: string;
}

export function DrawLine({
  origin = 'left',
  delayMs = 0,
  className = '',
}: DrawLineProps) {
  const { ref, visible } = useRevealOnce<HTMLDivElement>(false);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={delayStyle(delayMs)}
      className={`draw-line ${origin === 'center' ? 'origin-center' : 'origin-left'} ${
        visible ? 'is-visible' : ''
      } ${className}`.trim()}
    />
  );
}
