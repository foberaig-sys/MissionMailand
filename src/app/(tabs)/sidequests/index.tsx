import { router } from 'expo-router';
import { Fragment } from 'react';
import { Text } from 'react-native';

import { SIDEQUESTS } from '../../../game/sidequests';
import { useGame } from '../../../store';
import { Card, Footnote, Page, Row, SectionTitle } from '../../../ui/components';
import { Symbol } from '../../../ui/Symbol';
import { type, useTheme } from '../../../ui/theme';

export default function SidequestsScreen() {
  const { state } = useGame();
  const theme = useTheme();
  return (
    <Page>
      <Text style={[type.body, { color: theme.secondary, paddingHorizontal: 4 }]}>
        Straßenumfragen für zwischendurch, an jedem Tag spielbar. Tippt eine Frage an, um sie groß auf Italienisch zu zeigen.
      </Text>
      {SIDEQUESTS.map((group) => (
        <Fragment key={group.title}>
          <SectionTitle detail={`${group.quests.filter((q) => state.side.includes(q.id)).length} von ${group.quests.length}`}>
            {group.title}
          </SectionTitle>
          <Card inset={52}>
            {group.quests.map((quest) => {
              const done = state.side.includes(quest.id);
              return (
                <Row
                  key={quest.id}
                  title={quest.text}
                  subtitle={quest.it}
                  leading={<Symbol name={done ? 'checkmark.circle.fill' : 'circle'} size={24} color={done ? theme.thread : theme.secondary} />}
                  chevron
                  onPress={() => router.push({ pathname: '/quest', params: { id: quest.id } })}
                />
              );
            })}
          </Card>
          <Footnote>{group.how}</Footnote>
        </Fragment>
      ))}
      <Footnote>Sidequests laufen nur zum Spaß und ändern nichts am Punktestand.</Footnote>
    </Page>
  );
}
