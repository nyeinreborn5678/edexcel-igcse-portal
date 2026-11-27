import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

function normalizeMathText(text = '') {
  return String(text)
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr.trim()}$`)
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\\([a-zA-Z]+)/g, '\\$1');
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
