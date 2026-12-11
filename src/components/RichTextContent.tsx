import { Fragment, type ReactNode } from 'react';
import { sanitizeExternalUrl } from '../utils/videoUrl';

interface RichTextContentProps {
  paragraphs: string[];
  emptyMessage?: string;
  theme?: 'dark' | 'light';
}

const INLINE_TOKEN_RE =
  /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)|\*\*([^*]+)\*\*|\*([^*\n]+)\*|_([^_\n]+)_|`([^`]+)`|(https?:\/\/[^\s<]+))/g;

function renderInline(text: string, keyPrefix: string, isLight: boolean): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let matchIndex = 0;

  for (const match of text.matchAll(INLINE_TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }

    const key = `${keyPrefix}-${matchIndex++}`;
    const [, full, linkLabel, linkHref, boldText, italicStar, italicUnder, codeText, bareUrl] =
      match;

    const linkClass = isLight
      ? 'font-medium text-slate-900 underline decoration-slate-400 underline-offset-2 transition hover:text-slate-600'
      : 'font-medium text-rose-300 underline decoration-rose-400/50 underline-offset-2 transition hover:text-rose-200 hover:decoration-rose-200';

    if (linkLabel && linkHref) {
      const safeHref = sanitizeExternalUrl(linkHref);
      nodes.push(
        <a
          key={key}
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {renderInline(linkLabel, `${key}-lbl`, isLight)}
        </a>
      );
    } else if (boldText) {
      nodes.push(
        <strong
          key={key}
          className={isLight ? 'font-semibold text-slate-900' : 'font-semibold text-white'}
        >
          {renderInline(boldText, `${key}-b`, isLight)}
        </strong>
      );
    } else if (italicStar || italicUnder) {
      const inner = italicStar ?? italicUnder ?? '';
      nodes.push(
        <em
          key={key}
          className={isLight ? 'italic text-slate-700' : 'italic text-rose-100/90'}
        >
          {renderInline(inner, `${key}-i`, isLight)}
        </em>
      );
    } else if (codeText) {
      nodes.push(
        <code
          key={key}
          className={
            isLight
              ? 'rounded bg-slate-100 px-1.5 py-0.5 text-[0.9em] text-slate-800'
              : 'rounded bg-white/10 px-1.5 py-0.5 text-[0.9em] text-rose-200'
          }
        >
          {codeText}
        </code>
      );
    } else if (bareUrl) {
      // Trim trailing sentence punctuation like "." or "," if attached to bare URL
      const trailingMatch = bareUrl.match(/([.,!?;:)]+)$/);
      const cleanUrl = trailingMatch
        ? bareUrl.slice(0, bareUrl.length - trailingMatch[1].length)
        : bareUrl;
      const trailing = trailingMatch ? trailingMatch[1] : '';
      const safeHref = sanitizeExternalUrl(cleanUrl);
      nodes.push(
        <Fragment key={key}>
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`break-all ${linkClass}`}
          >
            {cleanUrl}
          </a>
          {trailing}
        </Fragment>
      );
    } else {
      nodes.push(full);
    }

    lastIndex = start + full.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

const BULLET_RE = /^\s*(?:[-*]|\u2022)\s+(.+)$/;
const ORDERED_RE = /^\s*\d+\.\s+(.+)$/;
const HEADING_RE = /^\s*#{1,3}\s+(.+)$/;

function renderParagraphBlock(block: string, blockIndex: number, isLight: boolean): ReactNode {
  const lines = block.split(/\r?\n/);
  const elements: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }

    const headingMatch = line.match(HEADING_RE);
    if (headingMatch) {
      elements.push(
        <h3
          key={`b-${blockIndex}-h-${i}`}
          className={`pt-1 text-base font-bold sm:text-lg ${
            isLight ? 'text-slate-900' : 'text-white'
          }`}
        >
          {renderInline(headingMatch[1], `b-${blockIndex}-h-${i}`, isLight)}
        </h3>
      );
      i += 1;
      continue;
    }

    if (BULLET_RE.test(line)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length) {
        const m = lines[i].match(BULLET_RE);
        if (!m) break;
        items.push(m[1]);
        i += 1;
      }
      elements.push(
        <ul
          key={`b-${blockIndex}-ul-${startIdx}`}
          className={`list-disc space-y-1.5 pl-5 ${
            isLight ? 'marker:text-slate-500' : 'marker:text-rose-400'
          }`}
        >
          {items.map((item, idx) => (
            <li key={idx}>
              {renderInline(item, `b-${blockIndex}-ul-${startIdx}-${idx}`, isLight)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (ORDERED_RE.test(line)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length) {
        const m = lines[i].match(ORDERED_RE);
        if (!m) break;
        items.push(m[1]);
        i += 1;
      }
      elements.push(
        <ol
          key={`b-${blockIndex}-ol-${startIdx}`}
          className={`list-decimal space-y-1.5 pl-5 ${
            isLight ? 'marker:text-slate-600' : 'marker:text-rose-300'
          }`}
        >
          {items.map((item, idx) => (
            <li key={idx}>
              {renderInline(item, `b-${blockIndex}-ol-${startIdx}-${idx}`, isLight)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular text lines until next list/heading/blank line
    const textLines: string[] = [];
    const startIdx = i;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !BULLET_RE.test(lines[i]) &&
      !ORDERED_RE.test(lines[i]) &&
      !HEADING_RE.test(lines[i])
    ) {
      textLines.push(lines[i]);
      i += 1;
    }

    elements.push(
      <p key={`b-${blockIndex}-p-${startIdx}`}>
        {textLines.map((tLine, idx) => (
          <Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(tLine, `b-${blockIndex}-p-${startIdx}-${idx}`, isLight)}
          </Fragment>
        ))}
      </p>
    );
  }

  return <Fragment key={`block-${blockIndex}`}>{elements}</Fragment>;
}

export function RichTextContent({
  paragraphs,
  emptyMessage = 'No description added for this module yet.',
  theme = 'dark',
}: RichTextContentProps) {
  const isLight = theme === 'light';
  const nonEmpty = paragraphs.filter((p) => p.trim().length > 0);

  if (nonEmpty.length === 0) {
    return (
      <p className={`italic ${isLight ? 'text-slate-400' : 'text-rose-200/40'}`}>
        {emptyMessage}
      </p>
    );
  }

  return (
    <div
      className={`space-y-4 text-sm leading-relaxed sm:text-base ${
        isLight ? 'text-slate-700' : 'text-rose-50/80'
      }`}
    >
      {nonEmpty.map((para, idx) => renderParagraphBlock(para, idx, isLight))}
    </div>
  );
}
