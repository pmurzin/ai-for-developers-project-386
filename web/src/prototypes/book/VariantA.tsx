// PROTOTYPE: вариант A — мастер по шагам (тип → дата и время → данные → подтверждение).
import {
  Alert,
  Button,
  Chip,
  Group,
  Loader,
  Radio,
  SimpleGrid,
  Stack,
  Stepper,
  Text,
  Title,
} from "@mantine/core";
import { useState } from "react";

import { ConfirmationDetails, GuestForm, SelectionSummary } from "./shared";
import type { Booking, MeetingType, Slot } from "./stub";
import {
  bookingDays,
  createBooking,
  dayLabel,
  fetchSlots,
  isWeekend,
  meetingTypes,
  timeLabel,
} from "./stub";

export function VariantA() {
  const [step, setStep] = useState(0);
  const [type, setType] = useState<MeetingType | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);

  const load = (id: string, d: string) => {
    setLoading(true);
    void fetchSlots(id, d).then((result) => {
      setSlots(result);
      setLoading(false);
    });
  };

  const reset = () => {
    setStep(0);
    setType(null);
    setDay(null);
    setSlot(null);
    setConflict(false);
    setBooking(null);
  };

  const submit = (name: string, email: string) => {
    if (!type || !slot) return;
    setSubmitting(true);
    void createBooking(type.id, slot.start, name, email).then((result) => {
      setSubmitting(false);
      if (result.ok) {
        setBooking(result.booking);
        setStep(3);
      } else {
        setConflict(true); // назад к слотам: занятый исчезнет из списка
        setStep(1);
        if (type && day) load(type.id, day);
      }
    });
  };

  return (
    <Stack gap="lg" pb={80}>
      <Title order={1}>Запись на звонок</Title>
      <Text size="sm" c="dimmed">
        Вариант A: последовательные шаги. Демо конфликта: выберите 10:00 в первый рабочий день.
      </Text>
      <Stepper active={step}>
        <Stepper.Step label="Тип встречи" description="Что обсуждаем">
          <Stack gap="md" mt="md">
            <Radio.Group
              value={type?.id ?? ""}
              onChange={(id) => {
                const next = meetingTypes.find((t) => t.id === id) ?? null;
                setType(next);
                setSlot(null);
                if (next && day) load(next.id, day);
              }}
            >
              <Stack gap="sm">
                {meetingTypes.map((t) => (
                  <Radio
                    key={t.id}
                    value={t.id}
                    label={`${t.title} · ${t.durationMinutes} мин`}
                    description={t.description}
                  />
                ))}
              </Stack>
            </Radio.Group>
            <Group>
              <Button disabled={!type} onClick={() => setStep(1)}>
                Далее
              </Button>
            </Group>
          </Stack>
        </Stepper.Step>

        <Stepper.Step label="Дата и время" description="Свободные слоты">
          <Stack gap="md" mt="md">
            {conflict && (
              <Alert color="red" title="Выбранное время уже занято">
                Пока вы заполняли форму, слот забронировали. Список обновлён — выберите другое
                время.
              </Alert>
            )}
            <Chip.Group
              value={day ?? ""}
              onChange={(value) => {
                const d = value || null;
                setDay(d);
                setSlot(null);
                if (type && d) load(type.id, d);
              }}
            >
              <Group gap="xs">
                {bookingDays().map((d) => (
                  <Chip key={d} value={d} disabled={isWeekend(d)} variant="light">
                    {dayLabel(d)}
                  </Chip>
                ))}
              </Group>
            </Chip.Group>
            {!day && <Text c="dimmed">Выберите день — доступны 14 дней, время в UTC.</Text>}
            {day && loading && <Loader size="sm" />}
            {day && !loading && slots.length === 0 && (
              <Text c="dimmed">На этот день свободных слотов нет. Попробуйте другой.</Text>
            )}
            {day && !loading && slots.length > 0 && (
              <SimpleGrid cols={{ base: 3, sm: 4, md: 6 }}>
                {slots.map((s) => (
                  <Button
                    key={s.start}
                    variant={slot?.start === s.start ? "filled" : "light"}
                    onClick={() => setSlot(s)}
                  >
                    {timeLabel(s.start)}
                  </Button>
                ))}
              </SimpleGrid>
            )}
            <Group>
              <Button variant="subtle" onClick={() => setStep(0)}>
                Назад
              </Button>
              <Button disabled={!slot} onClick={() => setStep(2)}>
                Далее
              </Button>
            </Group>
          </Stack>
        </Stepper.Step>

        <Stepper.Step label="Ваши данные" description="Имя и email">
          <Stack gap="md" mt="md" maw={420}>
            {type && day && slot && (
              <SelectionSummary type={type} day={day} start={slot.start} end={slot.end} />
            )}
            <GuestForm submitting={submitting} onSubmit={submit} />
            <Group>
              <Button variant="subtle" onClick={() => setStep(1)}>
                Назад
              </Button>
            </Group>
          </Stack>
        </Stepper.Step>

        <Stepper.Completed>
          <Stack gap="md" mt="md">
            {booking && (
              <>
                <Alert color="green" title="Вы записаны!">
                  <ConfirmationDetails booking={booking} />
                </Alert>
                <Text size="sm" c="dimmed">
                  Слот исчез из списка доступных, организатор уже видит бронь.
                </Text>
                <Group>
                  <Button variant="light" onClick={reset}>
                    Записаться ещё раз
                  </Button>
                </Group>
              </>
            )}
          </Stack>
        </Stepper.Completed>
      </Stepper>
    </Stack>
  );
}
