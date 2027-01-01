import { Stack } from '../../components/Layout';
import { HiddenFilesPanel } from './HiddenFilesPanel';
import { ColorModulationPanel } from './ColorModulationPanel';
import { LocalePanel } from './LocalePanel';
import { ThemePanel } from './ThemePanel';
import { AppearancePanel } from './AppearancePanel';

export function GeneralPanel(): React.JSX.Element {
  return (
    <Stack $gap={5}>
      <ThemePanel />
      <AppearancePanel />
      <LocalePanel />
      <HiddenFilesPanel scope="global" />
      <ColorModulationPanel scope="global" />
    </Stack>
  );
}
