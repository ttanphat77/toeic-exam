import { Box, Text, type BoxProps } from "@chakra-ui/react";
import { Fragment, type ReactNode } from "react";

// Bộ hiển thị Markdown tối giản cho lời giải thích và transcript.
// Hỗ trợ đoạn văn, xuống dòng, **chữ đậm** và *chữ nghiêng*.

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1] !== undefined) nodes.push(<strong key={match.index}>{match[1]}</strong>);
    else nodes.push(<em key={match.index}>{match[2]}</em>);
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function Markdown({ text, ...props }: { text: string } & BoxProps) {
  const paragraphs = text.split(/\n\s*\n/);
  return (
    <Box {...props}>
      {paragraphs.map((para, i) => (
        <Text key={i} mb={i < paragraphs.length - 1 ? "2" : "0"}>
          {para.split("\n").map((line, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {renderInline(line)}
            </Fragment>
          ))}
        </Text>
      ))}
    </Box>
  );
}
