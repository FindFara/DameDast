import { MarkdownIt, createDOMPurify } from './vendor/markdown.js';

// The browser uses sanitized HTML; document-free consumers keep HTML escaped.
const purifiers = new WeakMap();
const parsers = new Map();
function renderer(allowHtml) {
  if (parsers.has(allowHtml)) return parsers.get(allowHtml);
  const parser = new MarkdownIt({ html: allowHtml, breaks: true, linkify: true });
  const linkOpen = parser.renderer.rules.link_open || ((tokens,index,options,env,self) => self.renderToken(tokens,index,options));
  parser.renderer.rules.link_open = (tokens,index,options,env,self) => {
    tokens[index].attrSet('target','_blank');
    tokens[index].attrSet('rel','noopener noreferrer');
    return linkOpen(tokens,index,options,env,self);
  };
  parser.renderer.rules.table_open = () => '<div class="language-table-wrap"><table dir="auto">\n';
  parser.renderer.rules.table_close = () => '</table></div>\n';
  parser.core.ruler.after('inline','lesson-direction', state => {
    for (const [index,token] of state.tokens.entries()) {
      if (['paragraph_open','heading_open','list_item_open','th_open','td_open'].includes(token.type)) token.attrSet('dir','auto');
      if (token.type === 'inline' && state.tokens[index-2]?.type === 'list_item_open' && token.children?.[0]?.type === 'text')
        token.children[0].content = token.children[0].content.replace(/^\[([ xX])\]\s+/, (_,checked) => checked === ' ' ? '☐ ' : '☑ ');
    }
  });
  parsers.set(allowHtml,parser);
  return parser;
}
export function renderMarkdown(source) {
  let markdown = String(source ?? '').replace(/^\uFEFF/,'').replace(/\u0000/g,'').replace(/\r\n?/g,'\n');
  // Some exported notes wrap the complete document in an MD code fence.
  const wrapped = /^\s*(`{3,}|~{3,})(?:markdown|md)\s*\n([\s\S]*?)\n\1\s*$/i.exec(markdown);
  if (wrapped) markdown = wrapped[2];
  markdown = markdown.replace(/^---\n(?=[\s\S]*?\n---(?:\n|$))((?:[^\n]*\n)*?)---(?:\n|$)/, (all,body) => /^\s*[\w-]+\s*:/m.test(body) ? '' : all);
  const browserWindow = globalThis.window;
  let purifier = null;
  if (browserWindow?.document) {
    if (!purifiers.has(browserWindow)) purifiers.set(browserWindow,createDOMPurify(browserWindow));
    const candidate = purifiers.get(browserWindow);
    if (candidate.isSupported) purifier = candidate;
  }
  const html = renderer(!!purifier).render(markdown);
  return purifier ? purifier.sanitize(html, {
    USE_PROFILES: {html:true},
    FORBID_TAGS: ['style','form','input','button','textarea','select'],
    FORBID_ATTR: ['style'],
  }) : html;
}
