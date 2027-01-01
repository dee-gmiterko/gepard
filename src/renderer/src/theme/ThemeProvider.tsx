import { useEffect, useMemo, type ReactNode } from 'react';
import { ThemeProvider as StyledThemeProvider, createGlobalStyle } from 'styled-components';
import { DEFAULT_APPEARANCE, type SystemPreference } from '@gepard/common';
import { useSystemPreference } from '../queries/systemPreference';
import { HIGH_CONTRAST_QUERIES } from './media';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useThemeTemplateId, useThemes } from '../queries/theme';
import { useAppearance } from '../queries/appearance';
import { buildTheme } from './tokens';
import { resolveTemplate } from '../helpers/theme';

const GlobalStyle = createGlobalStyle`
  :root {
    color-scheme: ${({ theme }) => theme.mode};
    zoom: ${({ theme }) => theme.uiScale};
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
  const { data: appearance = DEFAULT_APPEARANCE } = useAppearance();
  const theme = useMemo(() => {
    const resolved: SystemPreference = {
      ...systemPreference,
      contrast: systemPreference.contrast === 'high' || highContrast ? 'high' : 'normal',
    };
    return buildTheme(
      resolveTemplate(resolvedTemplateId, resolved, templates ?? []),
      appearance.fontSize,
      appearance.uiScale,
    );
  }, [resolvedTemplateId, systemPreference, highContrast, templates, appearance]);

  return (
    <StyledThemeProvider theme={theme}>
      <GlobalStyle />
      {children}
    </StyledThemeProvider>
  );
}
