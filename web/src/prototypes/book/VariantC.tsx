// PROTOTYPE: вариант C — лента всех 14 дней со слотами, форма в модалке.
import {
  Accordion,
  Alert,
  Button,
  Chip,
  Group,
  Loader,
  Modal,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useEffect, useState } from "react";

import { ConfirmationDetails, GuestForm, SelectionSummary } from "./shared";
import type { Booking, Slot } from "./stub";
import {
  bookingDays,
  createBooking,
  dayLabel,
  fetchAllSlots,
  isWeekend,
  meetingTypes,
  timeLabel,
} from "./stub";

export function VariantC() {
  const [typeId, setTypeId] = useState(meetingTypes[1].id);
  const type = meetingTypes.find((t) => t.id === typeId) ?? meetingTypes[0];
  const [slotsByDay, setSlotsByDay] = useState<Record<string, Slot[]>>({});
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<{ day: string; slot: Slot } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);

  const reload = (id: string) => {
    setLoading(true);
    void fetchAllSlots(id).then((result) => {
      setSlotsByDay(result);
      setLoading(false);
    });
  };

  useEffect(() => {
    let cancelled = false;
    void fetchAllSlots(typeId).then((result) => {
      if (cancelled) return;
      setSlotsByDay(result);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [typeId]);

  const submit = (name: string, email: string) => {
    if (!selected) return;
    setSubmitting(true);
    void createBooking(typeId, selected.slot.start, name, email).then((result) => {
      setSubmitting(false);
      reload(typeId); // и после успеха, и после конфликта лента обновляется
      if (result.ok) {
        setSelected(null);
        setBooking(result.booking);
      } else {
        setConflict(true);
        setSelected(null);
      }
    });
  };

  return (
    <Stack gap="lg" pb={80}>
      <Title order={1}>Запись на звонок</Title>
      <Text size="sm" c="dimmed">
        Вариант C: вся лента 14 дней сразу, форма — в модалке. Демо конфликта: 10:00 в первый
        рабочий день.
      </Text>

      <Accordion
        defaultValue={typeId}
        onChange={(id) => {
          if (id) {
            setTypeId(id);
            setLoading(true);
          }
        }}
      >
        {meetingTypes.map((t) => (
          <Accordion.Item key={t.id} value={t.id}>
            <Accordion.Control>
              {t.title} · {t.durationMinutes} мин
            </Accordion.Control>
            <Accordion.Panel>{t.description}</Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>

      {booking && (
        <Alert color="green" title="Вы записаны!" withCloseButton onClose={() => setBooking(null)}>
          <ConfirmationDetails booking={booking} />
        </Alert>
      )}
      {conflict && (
        <Alert
          color="red"
          title="Выбранное время уже занято"
          withCloseButton
          onClose={() => setConflict(false)}
        >
          Пока вы заполняли форму, слот забронировали. Лента обновлена — выберите другое время.
        </Alert>
      )}

      <Text fw={600}>{type.title}: свободные старты на 14 дней, время UTC</Text>
      {loading && <Loader size="sm" />}
      {!loading &&
        bookingDays().map((day) => {
          const slots = slotsByDay[day] ?? [];
          return (
            <Paper key={day} withBorder p="sm" radius="md">
              <Stack gap="xs">
                <Text fw={600} size="sm">
                  {dayLabel(day)}
                </Text>
                {isWeekend(day) ? (
                  <Text size="sm" c="dimmed">
                    Выходной
                  </Text>
                ) : slots.length === 0 ? (
                  <Text size="sm" c="dimmed">
                    Нет свободных слотов
                  </Text>
                ) : (
                  <Group gap="xs">
                    {slots.map((s) => (
                      <Chip
                        key={s.start}
                        variant="light"
                        checked={false}
                        onClick={() => setSelected({ day, slot: s })}
                      >
                        {timeLabel(s.start)}
                      </Chip>
                    ))}
                  </Group>
                )}
              </Stack>
            </Paper>
          );
        })}

      <Modal
        opened={selected !== null}
        onClose={() => setSelected(null)}
        title="Подтверждение записи"
        centered
      >
        {selected && (
          <Stack gap="md">
            <SelectionSummary
              type={type}
              day={selected.day}
              start={selected.slot.start}
              end={selected.slot.end}
            />
            <GuestForm submitting={submitting} onSubmit={submit} />
          </Stack>
        )}
      </Modal>

      <Button variant="subtle" component="a" href="/">
        На главную
      </Button>
    </Stack>
  );
}
