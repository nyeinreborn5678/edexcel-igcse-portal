import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Protect fenced code blocks (```...```) and inline code (`...`) before any text normalization.
function protectCode(text = '') {
  const spans = [];
  const placeholder = (idx) => `@@CODE_SPAN_${idx}@@`;

  // Fenced code blocks first
  let out = String(text).replace(/(^|\n)(```[\s\S]*?```)(?=\n|$)/g, (match, lead, block) => {
    const id = spans.length;
    spans.push({ kind: 'block', lead, content: block });
    return `${lead}${placeholder(id)}`;
  });

  // Inline code spans (handles single or multiple backticks)
  out = out.replace(/(`+)([\s\S]*?)\1/g, (match, ticks, inner) => {
    const id = spans.length;
    spans.push({ kind: 'inline', ticks, content: inner });
    return placeholder(id);
  });

  return { text: out, spans };
}

function restoreCode(text = '', spans = []) {
  return String(text).replace(/@@CODE_SPAN_(\d+)@@/g, (_, idx) => {
    const span = spans[Number(idx)];
    if (!span) return '';
    if (span.kind === 'block') {
      return span.content;
    }
    return `${span.ticks}${span.content}${span.ticks}`;
  });
}

function normalizeMathBlocks(text = '') {
  return String(text)
    // Convert \[...\] into display math $$...$$
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    // Convert \(...\) into inline math $...$
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr.trim()}$`)
    // Collapse 3+ consecutive $ into $$
    .replace(/\${3,}/g, '$$');
}

function unescapeDoubleEscapedTexCommands(text = '') {
  const blocks = [];
  const protectedText = String(text).replace(/\$\$[\s\S]*?\$\$/g, (m) => {
    const id = blocks.length;
    blocks.push(m);
    return `@@DISPLAY_MATH_${id}@@`;
  });

  const texCommands = [
    'text', 'mathrm', 'mathbf', 'mathit', 'mathcal',
    'frac', 'dfrac', 'tfrac', 'sqrt', 'cbrt',
    'times', 'cdot', 'div', 'pm', 'mp', 'approx', 'neq', 'le', 'ge', 'leq', 'geq', 'equiv',
    'rightarrow', 'leftarrow', 'leftrightarrow', 'Rightarrow', 'Leftarrow', 'Leftrightarrow', 'rightleftharpoons',
    'sum', 'prod', 'int', 'oint', 'lim', 'infty', 'partial', 'nabla',
    'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta', 'theta', 'vartheta',
    'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho', 'sigma', 'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega',
    'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Upsilon', 'Phi', 'Psi', 'Omega',
    'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'ln', 'log', 'exp',
    'vec', 'hat', 'bar', 'overline', 'underline', 'tilde', 'circ', 'degree',
    'left', 'right', 'begin', 'end', 'aligned', 'array', 'cases', 'ce'
  ].join('|');

  const unescaped = protectedText.replace(
    new RegExp(`\\\\\\\\(?=(?:${texCommands})\\b)`, 'g'),
    '\\'
  );

  return unescaped.replace(/@@DISPLAY_MATH_(\d+)@@/g, (_, id) => blocks[Number(id)] || '');
}

function sanitizeMathBreaksOutsideCode(text = '') {
  const blocks = [];
  let out = String(text).replace(/\$\$[\s\S]*?\$\$/g, (m) => {
    const id = blocks.length;
    blocks.push(m);
    return `@@DISPLAY_MATH_${id}@@`;
  });

  // Turn standalone $$\\$$ or $\\$ blocks into newlines
  out = out
    .replace(/\$\$\s*\\\\\s*\$\$/g, '\n')
    .replace(/(?<!\$)\$\s*\\\\\s*\$(?!\$)/g, '\n')
    // Remove trailing \\ right before closing $$ or inline $
    .replace(/\\\\+(?=\s*\$\$)/g, '')
    .replace(/\\\\+(?=\s*\$(?!\$))/g, '')
    // Collapse standalone \\ lines outside math blocks
    .replace(/^[ \t]*\\\\[ \t]*$/gm, '');

  // Restore display math blocks, cleaning trailing stray backslashes right before $$
  out = out.replace(/@@DISPLAY_MATH_(\d+)@@/g, (_, id) => {
    const block = blocks[Number(id)] || '';
    return block.replace(/\\+(?=\s*\$\$)/g, '');
  });

  // Clean stray backslashes at end of lines or right before closing braces outside code
  out = out
    .replace(/(^|[^\\])\\(?=[ \t]*(\r?\n|$))/gm, '$1')
    .replace(/(\})\\(?=\s|$)/g, '$1')
    .replace(/\\\s+(?=\r?\n|$)/g, '\n');

  return out;
}

function escapeCurrencyDollars(text = '') {
  // Protect valid $$...$$ display blocks
  const blocks = [];
  let out = String(text).replace(/\$\$[\s\S]*?\$\$/g, (m) => {
    const id = blocks.length;
    blocks.push(m);
    return `@@DISPLAY_MATH_${id}@@`;
  });

  // Split around balanced inline $...$ spans (avoiding $$)
  const parts = out.split(/(\$(?!\$)[^$\n]+?\$(?!\$))/g);
  out = parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        // Inside inline math: clean accidental trailing \ before closing $ or }
        return part
          .replace(/\\+(?=\s*\$(?!\$))/g, '')
          .replace(/\\+(?=\s*\})/g, '');
      }
      // Outside inline math: escape currency-like $ followed by digits (e.g., $50, $12.50)
      // while leaving intentional math delimiters untouched.
      return part.replace(/(^|[^\\])\$(?=\d+(?:[.,]\d+)?(?:\b|[^A-Za-z0-9_\\]))/g, '$1\\$');
    })
    .join('');

  return out.replace(/@@DISPLAY_MATH_(\d+)@@/g, (_, id) => blocks[Number(id)] || '');
}

function normalizeMathText(text = '') {
  if (text == null) return '';

  const base = String(text).replace(/\r\n/g, '\n');
  const { text: protectedText, spans } = protectCode(base);

  // Only convert literal "\n" sequences if the text contains no real newlines
  // (common in JSON-escaped strings) and isn't already Markdown.
  const hasRealNewlines = protectedText.includes('\n');
  const withNewlines = hasRealNewlines
    ? protectedText
    : protectedText.replace(/\\n/g, '\n');

  let normalized = normalizeMathBlocks(withNewlines);
  normalized = unescapeDoubleEscapedTexCommands(normalized);
  normalized = sanitizeMathBreaksOutsideCode(normalized);
  normalized = escapeCurrencyDollars(normalized);

  return restoreCode(normalized, spans).trim();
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
          pre: ({ children }) => (
            <pre className="p-2.5 rounded bg-slate-900 text-slate-100 text-xs overflow-x-auto my-2">
              {children}
            </pre>
          ),
          code: ({ className, children, ...props }) => {
            const isBlock = Boolean(className && /language-/.test(className));
            if (isBlock) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-900 text-xs" {...props}>
                {children}
              </code>
            );
          }
        }}
      >
        {formatted}
      </ReactMarkdown>
    </div>
  );
}
