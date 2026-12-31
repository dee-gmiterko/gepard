import type { ChangeEvent } from 'react';
import styled from 'styled-components';
import { defineMessages, FormattedMessage, useIntl } from 'react-intl';
import { DEFAULT_APPEARANCE } from '@gepard/common';
import { Section } from '../../components/Section';
import { SectionHeading } from '../../components/SectionHeading';
import { Select } from '../../components/Select';
import { useAppearance, useSetAppearance } from '../../queries/appearance';

const messages = defineMessages({
  title: { id: 'settings.appearance.title', defaultMessage: 'Appearance' },
  fontSize: { id: 'settings.appearance.fontSize', defaultMessage: 'Font size' },
  uiScale: { id: 'settings.appearance.uiScale', defaultMessage: 'UI scale' },
});

const Fields = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[4]};
`;

const Field = styled.label`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.space[1]};
`;

const SIZES = [0.75, 0.8, 0.9, 1, 1.1, 1.2, 1.25, 1.5];

export function AppearancePanel(): React.JSX.Element {
  const intl = useIntl();
  const { data: appearance = DEFAULT_APPEARANCE } = useAppearance();
  const setAppearance = useSetAppearance();

  function changeFontSize(event: ChangeEvent<HTMLSelectElement>): void {
    setAppearance.mutate({ fontSize: Number(event.target.value) });
  }

  function changeUiScale(event: ChangeEvent<HTMLSelectElement>): void {
    setAppearance.mutate({ uiScale: Number(event.target.value) });
  }

  return (
    <Section $flush>
      <SectionHeading title={<FormattedMessage {...messages.title} />} />
      <Fields>
        <Field>
          {intl.formatMessage(messages.fontSize)}
          <Select value={appearance.fontSize} onChange={changeFontSize}>
            {SIZES.map((size) => (
              <option key={size} value={size}>
                {intl.formatNumber(size, { style: 'percent' })}
              </option>
            ))}
          </Select>
        </Field>
        <Field>
          {intl.formatMessage(messages.uiScale)}
          <Select value={appearance.uiScale} onChange={changeUiScale}>
            {SIZES.map((size) => (
              <option key={size} value={size}>
                {intl.formatNumber(size, { style: 'percent' })}
              </option>
            ))}
          </Select>
        </Field>
      </Fields>
    </Section>
  );
}
