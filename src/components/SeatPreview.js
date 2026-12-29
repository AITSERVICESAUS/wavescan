import React, {useState} from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet} from 'react-native';
import {Card} from './glass/Card';
import {C} from './glass/tokens';

const colors = {
  checked: C.success,
  sold: C.physical,
  held: C.warning,
  blocked: '#646579',
  available: '#FFFFFF',
};
const labels = {
  checked: 'Checked in',
  sold: 'Sold',
  held: 'Held',
  blocked: 'Blocked',
  available: 'Available',
};

export default function SeatPreview({data, select}) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState('');
  if (!data?.sections?.length) return null;
  return (
    <Card style={s.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{expanded: open}}
        onPress={() => setOpen(!open)}
        style={s.header}>
        <Text style={s.title}>Seat map</Text>
        <Text style={s.link}>{open ? 'Collapse' : 'Expand'}</Text>
      </Pressable>
      <ScrollView horizontal>
        {data.calendars.map(c => (
          <Pressable
            style={{paddingVertical: 12, paddingRight: 16}}
            key={c.id}
            accessibilityRole="button"
            onPress={() => {
              setDetail('');
              select(c.id);
            }}>
            <Text style={{color: c.id === data.calendar ? C.pink : C.muted}}>
              {c.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={s.legend}>
        {Object.keys(colors).map(k => (
          <Text key={k} style={{color: colors[k], fontSize: 12}}>
            ● {labels[k]}
          </Text>
        ))}
      </View>
      <ScrollView horizontal>
        <View>
          {(open ? data.sections : data.sections.slice(0, 1)).map(
            (section, i) => (
              <View key={i}>
                <Text style={s.heading}>{section.name}</Text>
                {(open ? section.rows : section.rows.slice(0, 4)).map(
                  (row, j) => (
                    <View key={j} style={s.row}>
                      <Text style={s.rowName}>{row.label}</Text>
                      {row.blocks.map((block, b) => (
                        <View key={b} style={s.block}>
                          {block.map((cell, k) => {
                            if (!cell) return <View key={k} style={s.cell} />;
                            const name = [
                              section.name,
                              row.label,
                              cell.number,
                            ].join(' ');
                            const description =
                              name + ' · ' + labels[cell.state];
                            return (
                              <Pressable
                                key={k}
                                accessibilityRole="button"
                                accessibilityLabel={description}
                                onPress={() => setDetail(name)}
                                style={[
                                  s.cell,
                                  {backgroundColor: colors[cell.state]},
                                ]}>
                                <Text style={s.number}>{cell.number}</Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      ))}
                    </View>
                  ),
                )}
              </View>
            ),
          )}
        </View>
      </ScrollView>
      <Text style={s.heading}>
        {detail ||
          (open
            ? 'Tap a seat to identify it'
            : 'First rows shown · Expand for all sections')}
      </Text>
    </Card>
  );
}
const s = StyleSheet.create({
  card: {marginTop: 16, padding: 16},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 42,
  },
  title: {fontSize: 17, color: C.text, fontWeight: '700'},
  link: {color: C.pink, fontWeight: '600'},
  legend: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  heading: {color: C.text, marginVertical: 10, fontSize: 13},
  row: {flexDirection: 'row', alignItems: 'center'},
  rowName: {color: C.muted, minWidth: 30},
  block: {flexDirection: 'row', marginRight: 14},
  cell: {
    minWidth: 30,
    height: 30,
    borderRadius: 8,
    margin: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {color: C.bg, fontWeight: '700', fontSize: 12},
});
