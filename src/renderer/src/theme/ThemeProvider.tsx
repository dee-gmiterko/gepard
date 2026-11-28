import { useEffect, useMemo, type ReactNode } from 'react';
import { ThemeProvider as StyledThemeProvider, createGlobalStyle } from 'styled-components';
import type { SystemPreference } from '@gepard/common';
import { useSystemPreference } from '../queries/systemPreference';
import { HIGH_CONTRAST_QUERIES } from './media';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useThemeTemplateId, useThemes } from '../queries/theme';
import { buildTheme } from './tokens';
import { resolveTemplate } from '../helpers/theme';

const GlobalStyle = createGlobalStyle`
  :root {
    color-scheme: ${({ theme }) => theme.mode};
  }

  * {
    box-sizing: border-box;
  }

  html,
  body,
  #root {
    height: 100%;
  }

  #root {
    container: app / inline-size;
  }

  body {
    margin: 0;
    background: ${({ theme }) => theme.colors.bg};
    color: ${({ theme }) => theme.colors.fg};
    font-family: ${({ theme }) => theme.font.ui};
    font-size: ${({ theme }) => theme.font.size.md};
    line-height: ${({ theme }) => theme.font.lineHeight};
  }

  ::highlight(gepard-find) {
    background: ${({ theme }) => theme.colors.warning};
    color: ${({ theme }) => theme.colors.bg};
  }

  ::highlight(gepard-find-current) {
    background: ${({ theme }) => theme.colors.accent};
    color: ${({ theme }) => theme.colors.bg};
  }

  code,
  pre {
    font-family: ${({ theme }) => theme.font.mono};
  }
`;

export function AppThemeProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const systemPreference = useSystemPreference();
  // Chromium reports the OS contrast setting on Windows and macOS; main covers Linux.
  const highContrast = useMediaQuery(HIGH_CONTRAST_QUERIES.join(', '));

  useEffect(() => {
    document.documentElement.dataset.motion = systemPreference.reducedMotion ? 'reduced' : 'normal';
  }, [systemPreference.reducedMotion]);

  const { data: templateId } = useThemeTemplateId();
  const resolvedTemplateId = templateId ?? null;
  const { data: templates } = useThemes();
  const theme = useMemo(() => {
    const resolved: SystemPreference = {
      ...systemPreference,
      contrast: systemPreference.contrast === 'high' || highContrast ? 'high' : 'normal',
    };
    return buildTheme(resolveTemplate(resolvedTemplateId, resolved, templates ?? []));
  }, [resolvedTemplateId, systemPreference, highContrast, templates]);

  return (
    <StyledThemeProvider theme={theme}>
      <GlobalStyle />
      {children}
    </StyledThemeProvider>
  );
}
