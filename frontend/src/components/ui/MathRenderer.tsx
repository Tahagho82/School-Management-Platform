'use client';

import React, { useMemo } from 'react';
import katex from 'katex';

interface MathRendererProps {
  content?: string | null;
  className?: string;
  as?: 'span' | 'div' | 'p';
}

interface Segment {
  type: 'text' | 'inline-math' | 'block-math';
  value: string;
}

export const MathRenderer: React.FC<MathRendererProps> = ({
  content,
  className = '',
  as = 'span',
}) => {
  const segments = useMemo(() => {
    if (!content) return [];

    const result: Segment[] = [];
    // Regex matches $$...$$ (block) and $...$ (inline)
    // Non-greedy matches between delimiters
    const regex = /(\$\$[\s\S]*?\$\$|\$[^\$\n]+?\$)/g;

    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(content)) !== null) {
      // Add preceding plain text
      if (match.index > lastIndex) {
        result.push({
          type: 'text',
          value: content.substring(lastIndex, match.index),
        });
      }

      const raw = match[0];
      if (raw.startsWith('$$') && raw.endsWith('$$')) {
        result.push({
          type: 'block-math',
          value: raw.slice(2, -2).trim(),
        });
      } else if (raw.startsWith('$') && raw.endsWith('$')) {
        result.push({
          type: 'inline-math',
          value: raw.slice(1, -1).trim(),
        });
      }

      lastIndex = regex.lastIndex;
    }

    // Add trailing text
    if (lastIndex < content.length) {
      result.push({
        type: 'text',
        value: content.substring(lastIndex),
      });
    }

    return result;
  }, [content]);

  if (!content) return null;

  const Component = as;

  return (
    <Component className={className}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          // Plain text is safe React node (no HTML injection)
          return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
        }

        const isBlock = seg.type === 'block-math';
        try {
          const html = katex.renderToString(seg.value, {
            displayMode: isBlock,
            throwOnError: false,
            trust: false,
          });

          if (isBlock) {
            return (
              <span
                key={idx}
                className="block my-2 text-center overflow-x-auto py-1"
                dir="ltr"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          }

          return (
            <span
              key={idx}
              className="inline-block mx-1 align-middle"
              dir="ltr"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          // Graceful fallback to raw text if KaTeX fails
          return (
            <span key={idx} className="text-red-500 font-mono text-sm">
              {isBlock ? `$$${seg.value}$$` : `$${seg.value}$`}
            </span>
          );
        }
      })}
    </Component>
  );
};

export default MathRenderer;
