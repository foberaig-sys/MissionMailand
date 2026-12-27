import { Text } from 'react-native';

import { SIDEQUESTS } from '../../../game/plan';
import { Card, Footnote, HowTo, Page, Row } from '../../../ui/components';
import { Symbol } from '../../../ui/Symbol';
import { type, useTheme } from '../../../ui/theme';

export default function SidequestsScreen() {
  const theme = useTheme();
  return (
    <Page>
      <Text style={[type.body, { color: theme.secondary, paddingHorizontal: 4 }]}>
        Straßenumfragen für zwischendurch. Ihr könnt sie an jedem Tag spielen.
      </Text>
      {SIDEQUESTS.map((quest) => (
        <Card key={quest.title} style={{ marginTop: 16 }}>
          <Row title={quest.title} leading={<Symbol name={quest.symbol} size={24} color={theme.thread} />} />
          <HowTo steps={quest.how} />
        </Card>
      ))}
      <Footnote>Sidequests laufen nur zum Spaß und ändern nichts am Punktestand.</Footnote>
    </Page>
  );
}
