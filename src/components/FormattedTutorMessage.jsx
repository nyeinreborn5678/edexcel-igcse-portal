import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

function escapeOrphanDollars(text = '') {
  // Protect valid $$...$$ blocks first
  const blocks = [];
  let out = String(text).replace(/\$\$[\s\S]*?\$\$/g, (m) => {
    const id = blocks.length;
    blocks.push(m);
    return `@@MATHBLOCK${id}@@`;
  });

  // Escape unpaired single $ outside balanced $...$ spans
  const parts = out.split(/(\$(?!\$)[^$\n]+?\$(?!\$))/g);
  out = parts
    .map((part, i) => {
      if (i % 2 === 1) return part;
      return part.replace(/(^|[^\\])\$(?=\s*(?:\\|[A-Za-z0-9(\[{])|$)/g, '$1\\$');
    })
    .join('');

  return out.replace(/@@MATHBLOCK(\d+)@@/g, (_, id) => blocks[Number(id)] || '');
}

function stripTrailingStrayBackslashes(text = '') {
  return String(text)
    // Remove an odd trailing "\" at the end of a line or entire string
    // (keeps intentional double "\\" line breaks when paired)
    .replace(/(^|[^\\])\\(?=[ \t]*(\r?\n|$))/gm, '$1')
    // Remove a stray "\" immediately after closing braces/text before whitespace/end
    .replace(/(\})\\(?=\s|$)/g, '$1')
    // Fix "\ " at the very end of a math-like clause before a newline
    .replace(/\\\s+(?=\r?\n|$)/g, '\n');
}

function cleanMathSpans(text = '') {
  return String(text)
    // Remove trailing "\" right before closing $$ or $
    .replace(/\\+(?=\s*\$\$)/g, '')
    .replace(/(?<!\\)\\(?=\s*\$(?!\$))/g, '')
    // Collapse accidental trailing "\" before closing braces inside math
    .replace(/\\+(?=\s*\})/g, '');
}

function sanitizeMathBreaks(text = '') {
  return String(text)
    // Turn standalone $$\\$$ or $\\$ blocks into normal newlines
    .replace(/\$\$\s*\\\\\s*\$\$/g, '\n')
    .replace(/(?<!\$)\$\s*\\\\\s*\$(?!\$)/g, '\n')
    // Remove trailing "\\" right before closing $$ or inline $
    .replace(/\\\\+(?=\s*\$\$)/g, '')
    .replace(/\\\\+(?=\s*\$(?!\$))/g, '')
    // Collapse standalone "\\" lines so remark-math does not parse them as broken TeX
    .replace(/^[ \t]*\\\\[ \t]*$/gm, '');
}

function normalizeMathText(text = '') {
  const cleanedRaw = stripTrailingStrayBackslashes(text);

  const normalized = cleanedRaw
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr.trim()}$`)
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\\([a-zA-Z]+)/g, '\\$1');

  const spanCleaned = cleanMathSpans(normalized);
  const dollarSafe = stripTrailingStrayBackslashes(escapeOrphanDollars(spanCleaned));
  return sanitizeMathBreaks(dollarSafe);
}

export default function FormattedTutorMessage({ content }) {
  const formatted = normalizeMathText(content);

  if (import.meta.env.DEV) {
    console.log('RAW_CONTENT:', JSON.stringify(content));
    console.log('FORMATTED:', JSON.stringify(formatted));
  }

  return (
    <div className="space-y-2 text-xs sm:text-sm leading-relaxed break-words overflow-x-auto">
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[
          [rehypeKatex, { strict: 'ignore', throwOnError: false }]
        ]}
        components={{
          h1: ({ children }) => <h3 className="text-sm font-bold mt-2 mb-1">{children}</h3>,
          h2: ({ children }) => <h3 className="text-sm font-bold mt-2 mb-1">{children}</h3>,
          h3: ({ children }) => <h4 className="text-xs sm:text-sm font-bold mt-2 mb-1">{children}</h4>,
          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1">{children}</ol>,
          p: ({ children }) => <p className="my-1">{children}</p>,
          code: ({ inline, children, ...props }) =>
            inline ? (
              <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-900 text-xs" {...props}>
                {children}
              </code>
            ) : (
              <pre className="p-2.5 rounded bg-slate-900 text-slate-100 text-xs overflow-x-auto my-2">
                <code {...props}>{children}</code>
              </pre>
            )
        }}
      >
        {formatted}
      </ReactMarkdown>
    </div>
  );
}