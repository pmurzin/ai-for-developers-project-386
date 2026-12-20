// PROTOTYPE: вариант B — всё на одном экране: типы слева, дни и слоты в центре, форма справа.
import {
  Alert,
  Button,
  Chip,
  Grid,
  Group,
  Loader,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { useEffect, useState } from "react";

import { ConfirmationDetails, GuestForm, SelectionSummary } from "./shared";
import type { Booking, Slot } from "./stub";
import {
  bookingDays,
  createBooking,
  dayLabel,
  fetchSlots,
  isWeekend,
  meetingTypes,
  timeLabel,
} from "./stub";

export function VariantB() {
  const [typeId, setTypeId] = useState(meetingTypes[1].id);
  const type = meetingTypes.find((t) => t.id === typeId) ?? meetingTypes[0];
  const firstWorkingDay = bookingDays().find((d) => !isWeekend(d)) ?? bookingDays()[0];
  const [day, setDay] = useState(firstWorkingDay);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);

  const reload = (id: string, d: string) => {
    setLoading(true);
    void fetchSlots(id, d).then((result) => {
      setSlots(result);
      setLoading(false);
    });
  };

  useEffect(() => {
    let cancelled = false;
    void fetchSlots(typeId, day).then((result) => {
      if (cancelled) return;
      setSlots(result);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [typeId, day]);

  const submit = (name: string, email: string) => {
    if (!slot) return;
    setSubmitting(true);
    void createBooking(typeId, slot.start, name, email).then((result) => {
      setSubmitting(false);
      if (result.ok) {
        setBooking(result.booking);
        setSlot(null);
        reload(typeId, day);
      } else {
        setConflict(true);
        setSlot(null);
        reload(typeId, day);
      }
    });
  };

  return (
    <Stack gap="lg" pb={80}>
      <Title order={1}>Запись на звонок</Title>
      <Text size="sm" c="dimmed">
        Вариант B: один экран, три колонки. Демо конфликта: 10:00 в первый рабочий день.
      </Text>
      <Grid>
        <Grid.Col span={{ base: 12, md: 3 }}>
          <Stack gap="xs">
            <Text fw={600}>Тип встречи</Text>
            {meetingTypes.map((t) => (
              <UnstyledButton
                key={t.id}
                onClick={() => {
                  setTypeId(t.id);
                  setSlot(null);
                  setBooking(null);
                  setConflict(false);
                  setLoading(true);
                }}
              >
                <Paper
                  withBorder
                  p="sm"
                  radius="md"
                  bg={t.id === typeId ? "blue.0" : undefined}
                  style={{
                    borderColor: t.id === typeId ? "var(--mantine-color-blue-5)" : undefined,
                  }}
                >
                  <Text fw={600} size="sm">
                    {t.title} · {t.durationMinutes} мин
                  </Text>
                  <Text size="xs" c="dimmed">
                    {t.description}
                  </Text>
                </Paper>
              </UnstyledButton>
            ))}
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 5 }}>
          <Stack gap="sm">
            <Text fw={600}>День и время (UTC)</Text>
            {conflict && (
              <Alert color="red" title="Выбранное время уже занято">
                Слот только что забронировали. Список обновлён — выберите другое время.
              </Alert>
            )}
            <Chip.Group
              value={day}
              onChange={(d) => {
                setDay(d);
                setSlot(null);
                setConflict(false);
                setLoading(true);
              }}
            >
              <Group gap="xs">
                {bookingDays().map((d) => (
                  <Chip key={d} value={d} disabled={isWeekend(d)} variant="light" size="xs">
                    {dayLabel(d)}
                  </Chip>
                ))}
              </Group>
            </Chip.Group>
            {loading && <Loader size="sm" />}
            {!loading && slots.length === 0 && (
              <Text c="dimmed">Свободных слотов нет. Выберите другой день.</Text>
            )}
            {!loading && slots.length > 0 && (
              <SimpleGrid cols={{ base: 3, sm: 4 }}>
                {slots.map((s) => (
                  <Button
                    key={s.start}
                    size="xs"
                    variant={slot?.start === s.start ? "filled" : "light"}
                    onClick={() => {
                      setSlot(s);
                      setBooking(null);
                    }}
                  >
                    {timeLabel(s.start)}
                  </Button>
                ))}
              </SimpleGrid>
            )}
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          <Stack gap="sm">
            <Text fw={600}>Ваша запись</Text>
            {booking ? (
              <Alert color="green" title="Вы записаны!">
                <ConfirmationDetails booking={booking} />
              </Alert>
            ) : slot ? (
              <>
                <SelectionSummary type={type} day={day} start={slot.start} end={slot.end} />
                <GuestForm submitting={submitting} onSubmit={submit} />
              </>
            ) : (
              <Paper withBorder p="md" radius="md">
                <Text size="sm" c="dimmed">
                  Выберите тип встречи, день и свободный старт — здесь появится форма.
                </Text>
              </Paper>
            )}
          </Stack>
        </Grid.Col>
      </Grid>
    </Stack>
  );
}
