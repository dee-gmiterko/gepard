import { useState } from 'react';
import { COLOR_MODULATION_EFFECTS, compileColorModulationRules } from '@gepard/common';
import { defineMessages, FormattedMessage, useIntl } from 'react-intl';
import styled from 'styled-components';
import { Caption } from '../../components/Caption';
import { Section } from '../../components/Section';
import { SectionHeading } from '../../components/SectionHeading';
import { TextArea } from '../../components/TextInput';

const messages = defineMessages({
  hint: {
    id: 'settings.colorModulation.hint',
    defaultMessage:
      'One glob rule per line: path followed by effects. Effects use rgba() or CSS filter functions.',
  },
  placeholder: {
    id: 'settings.colorModulation.placeholder',
    defaultMessage: 'src/**/*.ts rgba(255, 0, 0, 0.16) hue-rotate(90deg)',
  },
  effects: {
    id: 'settings.colorModulation.effects',
    defaultMessage: 'Allowed effects: {effects}',
  },
  invalid: {
    id: 'settings.colorModulation.invalid',
    defaultMessage: 'Ignored invalid rules: {rules}',
  },
  saveFailed: {
    id: 'settings.colorModulation.saveFailed',
    defaultMessage: 'Failed to save color modulation rules.',
  },
});

const Hint = styled(Caption)`
  display: block;
  margin-bottom: ${({ theme }) => theme.space[2]};
`;

const Warning = styled(Caption)`
  display: block;
  margin-top: ${({ theme }) => theme.space[1]};
  color: ${({ theme }) => theme.colors.danger};
`;

function parseRules(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

export interface ColorModulationEditorProps {
  title: string;
  rules: readonly string[] | undefined;
  failed: boolean;
  onSave: (rules: string[]) => void;
}

export function ColorModulationEditor({
  title,
  rules,
  failed,
  onSave,
}: ColorModulationEditorProps): React.JSX.Element {
  const intl = useIntl();
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? rules?.join('\n') ?? '';
  const entries = parseRules(text);
  const invalid = entries.filter((rule) => !compileColorModulationRules([rule]).length);

  function commit(): void {
    if (rules && entries.join('\n') === rules.join('\n')) return;
    onSave(entries);
  }

  return (
    <Section $flush>
      <SectionHeading title={title} />
      <Hint>
        <FormattedMessage {...messages.hint} />
        <br />
        <FormattedMessage
          {...messages.effects}
          values={{ effects: COLOR_MODULATION_EFFECTS.map((effect) => `${effect}(…)`).join(', ') }}
        />
      </Hint>
      <TextArea
        aria-label={title}
        value={text}
        placeholder={intl.formatMessage(messages.placeholder)}
        spellCheck={false}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
      />
      {invalid.length > 0 && (
        <Warning>
          <FormattedMessage {...messages.invalid} values={{ rules: invalid.join('; ') }} />
        </Warning>
      )}
      {failed && (
        <Warning>
          <FormattedMessage {...messages.saveFailed} />
        </Warning>
      )}
    </Section>
  );
}
