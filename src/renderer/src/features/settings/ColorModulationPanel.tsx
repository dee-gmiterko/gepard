import { defineMessages, useIntl } from 'react-intl';
import { useColorModulation, useSetColorModulation } from '../../queries/colorModulation';
import type { HiddenFilesScope } from '../../queries/keys';
import { ColorModulationEditor } from './ColorModulationEditor';

const messages = defineMessages({
  global: {
    id: 'settings.colorModulation.globalTitle',
    defaultMessage: 'Color modulation (all projects)',
  },
  project: {
    id: 'settings.project.colorModulation.title',
    defaultMessage: 'Color modulation (this project)',
  },
});

export function ColorModulationPanel({ scope }: { scope: HiddenFilesScope }): React.JSX.Element {
  const intl = useIntl();
  const { data } = useColorModulation(scope);
  const save = useSetColorModulation(scope);
  return (
    <ColorModulationEditor
      title={intl.formatMessage(messages[scope])}
      rules={data}
      failed={save.isError}
      onSave={(rules) => save.mutate(rules)}
    />
  );
}
