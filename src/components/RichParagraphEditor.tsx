import { useRef, useState } from 'react';
import { Bold, Eye, Italic, Link2, List, ListOrdered, Trash2 } from 'lucide-react';
import { RichTextContent } from './RichTextContent';

interface RichParagraphEditorProps {
  index: number;
  value: string;
  canRemove: boolean;
  onChange: (nextValue: string) => void;
  onRemove: () => void;
}

export function RichParagraphEditor({
  index,
  value,
  canRemove,
  onChange,
  onRemove,
}: RichParagraphEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const applyFormat = (
    prefix: string,
    suffix: string,
    placeholderText: string,
    linePrefix = false
  ) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(
        value
          ? `${value}${linePrefix ? '\n' : ' '}${prefix}${placeholderText}${suffix}`
          : `${prefix}${placeholderText}${suffix}`
      );
      return;
    }

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end);

    let replacement: string;
    let nextCursorStart: number;
    let nextCursorEnd: number;

    if (linePrefix) {
      const targetText = selected || placeholderText;
      const formattedLines = targetText
        .split(/\r?\n/)
        .map((line, idx) =>
          prefix === '1. ' ? `${idx + 1}. ${line}` : `${prefix}${line}`
        )
        .join('\n');
      const needsLeadingNewline = start > 0 && value[start - 1] !== '\n';
      replacement = `${needsLeadingNewline ? '\n' : ''}${formattedLines}`;
      nextCursorStart = start + (needsLeadingNewline ? 1 : 0);
      nextCursorEnd = start + replacement.length;
    } else {
      const inner = selected || placeholderText;
      replacement = `${prefix}${inner}${suffix}`;
      nextCursorStart = start + prefix.length;
      nextCursorEnd = nextCursorStart + inner.length;
    }

    const nextValue = value.slice(0, start) + replacement + value.slice(end);
    onChange(nextValue);

    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCursorStart, nextCursorEnd);
    });
  };

  const insertLink = () => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const label = selected || 'link text';
    const urlPlaceholder = 'https://';
    const replacement = `[${label}](${urlPlaceholder})`;
    const nextValue = value.slice(0, start) + replacement + value.slice(end);
    onChange(nextValue);

    window.requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const urlStart = start + label.length + 3;
      el.setSelectionRange(urlStart, urlStart + urlPlaceholder.length);
    });
  };

  const toolBtnClass =
    'inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100';

  return (
    <div className="rounded-xl border border-slate-300 bg-slate-50/70 p-2.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => applyFormat('**', '**', 'bold text')}
            title="Bold (**text**)"
            className={toolBtnClass}
          >
            <Bold className="h-3 w-3" />
            Bold
          </button>
          <button
            type="button"
            onClick={() => applyFormat('*', '*', 'italic text')}
            title="Italic (*text*)"
            className={toolBtnClass}
          >
            <Italic className="h-3 w-3" />
            Italic
          </button>
          <button
            type="button"
            onClick={insertLink}
            title="Hyperlink ([label](https://...))"
            className={toolBtnClass}
          >
            <Link2 className="h-3 w-3" />
            Link
          </button>
          <button
            type="button"
            onClick={() => applyFormat('- ', '', 'Bullet item', true)}
            title="Bullet list (- item)"
            className={toolBtnClass}
          >
            <List className="h-3 w-3" />
            Bullets
          </button>
          <button
            type="button"
            onClick={() => applyFormat('1. ', '', 'Step item', true)}
            title="Numbered list (1. item)"
            className={toolBtnClass}
          >
            <ListOrdered className="h-3 w-3" />
            List
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
              showPreview
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <Eye className="h-3 w-3" />
            {showPreview ? 'Edit' : 'Preview'}
          </button>

          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="rounded-md border border-slate-200 bg-white p-1 text-slate-400 transition hover:border-rose-200 hover:text-rose-600"
              aria-label={`Remove paragraph ${index + 1}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {showPreview ? (
        <div className="min-h-[82px] rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
          <RichTextContent
            paragraphs={[value]}
            theme="light"
            emptyMessage="Nothing to preview yet."
          />
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Paragraph ${index + 1} — supports **bold**, *italic*, [links](https://...), and - bullet points`}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
        />
      )}
    </div>
  );
}
