import { Markdown } from '../../components/markdown';
import { useItemHighlight } from './findSource';

export function FindMarkdown({
  findId,
  children,
}: {
  findId: string;
  children: string;
}): React.JSX.Element {
  return <Markdown highlight={useItemHighlight(findId)}>{children}</Markdown>;
}
