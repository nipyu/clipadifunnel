import { Fragment, type ReactNode } from 'react';
import { sanitizeExternalUrl } from '../utils/videoUrl';

interface RichTextContentProps {
  paragraphs: string[];
  emptyMessage?: string;
}

const INLINE_TOKEN_RE =
  /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)|\*\*([^*]+)\*\*|\*([^*\n]+)\*|_([^_\n]+)_|`([^`]+)`|(https?:\/\/[^\s<]+))/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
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

    if (linkLabel && linkHref) {
      const safeHref = sanitizeExternalUrl(linkHref);
      nodes.push(
        <a
          key={key}
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-rose-300 underline decoration-rose-400/50 underline-offset-2 transition hover:text-rose-200 hover:decoration-rose-200"
        >
          {renderInline(linkLabel, `${key}-lbl`)}
        </a>
      );
    } else if (boldText) {
      nodes.push(
        <strong key={key} className="font-semibold text-white">
          {renderInline(boldText, `${key}-b`)}
        </strong>
      );
    } else if (italicStar || italicUnder) {
      const inner = italicStar ?? italicUnder ?? '';
      nodes.push(
        <em key={key} className="italic text-rose-100/90">
          {renderInline(inner, `${key}-i`)}
        </em>
      );
    } else if (codeText) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-white/10 px-1.5 py-0.5 text-[0.9em] text-rose-200"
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
            className="break-all font-medium text-rose-300 underline decoration-rose-400/50 underline-offset-2 transition hover:text-rose-200 hover:decoration-rose-200"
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

function renderParagraphBlock(block: string, blockIndex: number): ReactNode {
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
          className="pt-1 text-base font-bold text-white sm:text-lg"
        >
          {renderInline(headingMatch[1], `b-${blockIndex}-h-${i}`)}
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
          className="list-disc space-y-1.5 pl-5 marker:text-rose-400"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `b-${blockIndex}-ul-${startIdx}-${idx}`)}</li>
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
          className="list-decimal space-y-1.5 pl-5 marker:text-rose-300"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `b-${blockIndex}-ol-${startIdx}-${idx}`)}</li>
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
            {renderInline(tLine, `b-${blockIndex}-p-${startIdx}-${idx}`)}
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
}: RichTextContentProps) {
  const nonEmpty = paragraphs.filter((p) => p.trim().length > 0);

  if (nonEmpty.length === 0) {
    return <p className="italic text-rose-200/40">{emptyMessage}</p>;
  }

  return (
    <div className="space-y-4 text-sm leading-relaxed text-rose-50/80 sm:text-base">
      {nonEmpty.map((para, idx) => renderParagraphBlock(para, idx))}
    </div>
  );
}
