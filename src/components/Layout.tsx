import type { ReactNode } from 'react';

interface HeadingProps {
  title: string;
  children?: ReactNode;
}

export const Heading = ({ title, children }: HeadingProps) => (
  <>
    <h1 tabIndex={-1}>{title}</h1>
    <p>{children}</p>
  </>
);

interface ScreenProps {
  className?: string;
  children: ReactNode;
  extra?: ReactNode;
  back?: { label: string; onClick: () => void };
  next: { label: string; onClick?: () => void; disabled?: boolean };
}

export const Screen = ({ className, children, extra, back, next }: ScreenProps) => (
  <>
    <main className={className}>{children}</main>
    <footer>
      {extra}
      {back && (
        <button type="button" onClick={back.onClick}>
          {back.label}
        </button>
      )}
      <button
        type="button"
        className="primary"
        onClick={next.onClick}
        disabled={next.disabled ?? !next.onClick}
      >
        {next.label}
      </button>
    </footer>
  </>
);
