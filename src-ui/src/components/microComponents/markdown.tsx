import Markdown from 'react-markdown';
import type { Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import 'katex/dist/katex.min.css';
import styles from "./markdown.module.css"

interface ProcessedMarkdownProps {
    text: string
}

// Links open in the default browser (main.ts catches target="_blank"),
// instead of navigating the Askerisk window away.
const components: Components = {
    a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
};

// Renders assistant text as markdown (GitHub flavored) with LaTeX math and
// syntax-highlighted code blocks (when the block names its language):
// $inline$ and $$display$$, ```python ... ```.
export function ProcessedMarkdown({ text }: ProcessedMarkdownProps) {

    return <div className={styles.text}>
        <Markdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex, rehypeHighlight]} components={components}>
            {normalizeMathDelimiters(text)}
        </Markdown>
    </div>
}

// remark-math only understands dollar signs, but models also write
// \( inline \) and \[ display \]. Convert those to dollars.
// It also only treats $$ as a display equation when the $$ sit on their
// own lines, while models usually write $$ x $$ on one line, so every
// $$ ... $$ is moved onto its own lines.
function normalizeMathDelimiters(text: string): string {
    return text
        .replace(/\\\[([\s\S]*?)\\\]/g, (_match, math) => `$$${math}$$`)
        .replace(/\\\(([\s\S]*?)\\\)/g, (_match, math) => `$${math}$`)
        .replace(/\$\$([\s\S]+?)\$\$/g, (_match, math) => `\n$$\n${math.trim()}\n$$\n`);
}

// Your own prompts are shown as typed, without markdown.
export function PlainText({ text }: ProcessedMarkdownProps) {
    return <div className={styles.plain}>{text}</div>
}
