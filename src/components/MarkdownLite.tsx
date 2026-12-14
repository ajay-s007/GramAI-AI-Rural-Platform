import { Fragment, ReactNode } from "react";

function renderInline(text: string): ReactNode[] {
  // Safely split bold (**text**) and https:// URLs without raw HTML injection
  const tokenRegex = /(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong
          key={idx}
          className="font-semibold text-[#0F172A] dark:text-white"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("http://") || part.startsWith("https://")) {
      const cleanUrl = part.replace(/[.,;!?]+$/, "");
      const trailing = part.slice(cleanUrl.length);
      return (
        <Fragment key={idx}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#15803D] dark:text-[#34D399] underline underline-offset-2 hover:text-[#14532D] dark:hover:text-[#6EE7B7] break-all"
          >
            {cleanUrl}
          </a>
          {trailing}
        </Fragment>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function MarkdownLite({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  const flushList = (keyPrefix: string) => {
    if (!listItems) return;
    if (listItems.ordered) {
      blocks.push(
        <ol
          key={keyPrefix}
          className="list-decimal pl-5 space-y-1.5 text-sm sm:text-[15px] leading-relaxed text-[#24382B] dark:text-[#E2E8F0]"
        >
          {listItems.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul
          key={keyPrefix}
          className="list-disc pl-5 space-y-1.5 text-sm sm:text-[15px] leading-relaxed text-[#24382B] dark:text-[#E2E8F0]"
        >
          {listItems.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      );
    }
    listItems = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`list-${index}`);
      return;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushList(`list-${index}`);
      blocks.push(
        <h3
          key={`h-${index}`}
          className="font-display text-base font-bold text-[#0F172A] dark:text-white pt-2 first:pt-0"
        >
          {renderInline(headingMatch[2])}
        </h3>
      );
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (listItems && listItems.ordered) {
        flushList(`list-${index}`);
      }
      if (!listItems) {
        listItems = { ordered: false, items: [] };
      }
      listItems.items.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      if (listItems && !listItems.ordered) {
        flushList(`list-${index}`);
      }
      if (!listItems) {
        listItems = { ordered: true, items: [] };
      }
      listItems.items.push(orderedMatch[1]);
      return;
    }

    flushList(`list-${index}`);
    blocks.push(
      <p
        key={`p-${index}`}
        className="text-sm sm:text-[15px] leading-relaxed text-[#24382B] dark:text-[#E2E8F0]"
      >
        {renderInline(line)}
      </p>
    );
  });

  flushList("list-end");

  return <div className="space-y-2.5">{blocks}</div>;
}
