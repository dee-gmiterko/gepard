import MarkdownToJsx from 'markdown-to-jsx/react';
import styled, { css } from 'styled-components';
import { useEffect, useRef } from 'react';
import { ZoomableImage } from '../ZoomableImage';
import { highlightRule, renderRule } from './renderRules';

const linkAndCode = css`
  a {
    color: ${({ theme }) => theme.colors.accent};
  }

  mark {
    background: ${({ theme }) => theme.colors.warning};
    color: ${({ theme }) => theme.colors.bg};
  }

  mark[data-find-current] {
    background: ${({ theme }) => theme.colors.accent};
  }

  code {
    font-family: ${({ theme }) => theme.font.mono};
    background: ${({ theme }) => theme.colors.bgSubtle};
    border-radius: ${({ theme }) => theme.radius.sm};
    padding: 0 3px;
  }
`;

const Prose = styled.div`
  color: ${({ theme }) => theme.colors.fg};
  font-size: ${({ theme }) => theme.font.size.md};
  line-height: ${({ theme }) => theme.font.lineHeight};

  > :first-child {
    margin-top: 0;
  }
  > :last-child {
    margin-bottom: 0;
  }

  p,
  ul,
  ol,
  pre,
  blockquote,
  table {
    margin: ${({ theme }) => theme.space[2]} 0;
  }

  ${linkAndCode}

  code {
    font-size: ${({ theme }) => theme.font.size.sm};
  }

  pre code {
    display: block;
    padding: ${({ theme }) => theme.space[2]};
    overflow: auto;
    background: none;
  }

  blockquote {
    margin-left: 0;
    padding-left: ${({ theme }) => theme.space[2]};
    border-left: 2px solid ${({ theme }) => theme.colors.border};
    color: ${({ theme }) => theme.colors.fgMuted};
  }
`;

const ProseImage = styled(ZoomableImage)`
  max-width: 100%;
  background: none;
  border: none;
`;

const ProseTable = styled.table`
  display: block;
  max-width: 100%;
  overflow: auto;
`;

function ProseLink(props: React.ComponentProps<'a'>): React.JSX.Element {
  return <a {...props} target="_blank" rel="noopener noreferrer" />;
}

const OVERRIDES = {
  a: { component: ProseLink },
  img: { component: ProseImage },
  table: { component: ProseTable },
};

const BLOCK_OPTIONS = { disableParsingRawHTML: true, overrides: OVERRIDES, renderRule };
const INLINE_OPTIONS = { disableParsingRawHTML: true, forceInline: true, overrides: OVERRIDES };

const InlineProse = styled.span`
  color: inherit;
  font: inherit;

  ${linkAndCode}
`;

export interface MarkdownHighlight {
  query: string;
  // Which occurrence of the query is the current match, if it is in this text.
  current: number | null;
}

export interface MarkdownProps {
  children: string;
  inline?: boolean;
  highlight?: MarkdownHighlight | null;
}

export function Markdown({
  children,
  inline = false,
  highlight = null,
}: MarkdownProps): React.JSX.Element {
  const Wrapper = inline ? InlineProse : Prose;
  const ref = useRef<HTMLElement | null>(null);
  const current = highlight?.current ?? null;

  useEffect(() => {
    if (current === null) return;
    ref.current?.querySelector('mark[data-find-current]')?.scrollIntoView({ block: 'center' });
  }, [current, highlight?.query]);

  const options = highlight
    ? { ...(inline ? INLINE_OPTIONS : BLOCK_OPTIONS), renderRule: highlightRule(highlight) }
    : inline
      ? INLINE_OPTIONS
      : BLOCK_OPTIONS;
  return (
    <Wrapper
      ref={(el: HTMLElement | null) => {
        ref.current = el;
      }}
    >
      <MarkdownToJsx options={options}>{children}</MarkdownToJsx>
    </Wrapper>
  );
}
