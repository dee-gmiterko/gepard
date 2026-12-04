import { Markdown } from '../../components/markdown';
import { useItemHighlight } from './findSource';

// Markdown for a searchable item, marking the active find query in its text.
export function FindMarkdown({
  findId,
  children,
}: {
  findId: string;
  children: string;
}): React.JSX.Element {
  return <Markdown highlight={useItemHighlight(findId)}>{children}</Markdown>;
}
