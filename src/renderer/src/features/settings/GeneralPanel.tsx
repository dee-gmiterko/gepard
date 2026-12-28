import { Stack } from '../../components/Layout';
import { HiddenFilesPanel } from './HiddenFilesPanel';
import { ColorModulationPanel } from './ColorModulationPanel';
import { LocalePanel } from './LocalePanel';
import { ThemePanel } from './ThemePanel';

export function GeneralPanel(): React.JSX.Element {
  return (
    <Stack $gap={5}>
      <ThemePanel />
      <LocalePanel />
      <HiddenFilesPanel scope="global" />
      <ColorModulationPanel scope="global" />
    </Stack>
  );
}
