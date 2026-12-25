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

  // Escape unpaired single $ (e.g. "Percentage yield= $\frac{...}")
  const parts = out.split(/(\$(?!\$)[^$\n]+?\$(?!\$))/g);
  out = parts
    .map((part, i) => {
      if (i % 2 === 1) return part; // balanced $...$ span
      return part.replace(/(^|[^\\])\$(?=\s*(?:\\|[A-Za-z0-9(\[{])|$)/g, '$1\\$');
    })
    .join('');

  return out.replace(/@@MATHBLOCK(\d+)@@/g, (_, id) => blocks[Number(id)] || '');
}

function normalizeMathText(text = '') {
  const normalized = String(text)
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr.trim()}$`)
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\\([a-zA-Z]+)/g, '\\$1');

  return escapeOrphanDollars(normalized);
}

export default function FormattedTutorMessage({ content }) {
  const formatted = normalizeMathText(content);

  return (
    <div className="space-y-2 text-xs sm:text-sm leading-relaxed break-words overflow-x-auto">
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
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