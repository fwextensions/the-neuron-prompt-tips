import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Props {
	content: string;
}

export function MarkdownRenderer({ content }: Props) {
	return (
		<div className="markdown-content min-w-0 max-w-full overflow-wrap-anywhere text-[#39342c]">
			<ReactMarkdown
				remarkPlugins={[remarkGfm]}
				components={{
					a: ({ ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
				}}
			>
				{content}
			</ReactMarkdown>
		</div>
	);
}
