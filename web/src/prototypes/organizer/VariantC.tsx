// PROTOTYPE: вариант C — аккордеон типов, форма в Collapse, встречи вертикальной Timeline.
import {
  Accordion,
  Alert,
  Badge,
  Button,
  Collapse,
  Group,
  Stack,
  Text,
  Timeline,
  Title,
} from "@mantine/core";
import { useState } from "react";

import { MeetingTypeForm } from "./shared";
import type { NewMeetingType } from "./shared";
import type { Booking, MeetingType } from "./stub";
import {
  formatCreated,
  formatDateTime,
  formatTimeRange,
  initialBookings,
  initialTypes,
  typeColor,
} from "./stub";

export function VariantC({ empty }: { empty: boolean }) {
  const [types, setTypes] = useState<MeetingType[]>(() => initialTypes(empty));
  const [bookings] = useState<Booking[]>(() => initialBookings(empty));
  const [formOpen, setFormOpen] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  const create = (value: NewMeetingType) => {
    setTypes((prev) => [
      ...prev,
      { id: `t${prev.length + 1}`, ...value, createdAt: new Date().toISOString() },
    ]);
    setFormOpen(false);
    setCreated(value.title);
  };

  return (
    <Stack gap="xl" pb={80}>
      <Title order={1}>Кабинет организатора</Title>
      <Text size="sm" c="dimmed">
        Вариант C: аккордеон типов, форма по кнопке, встречи — вертикальная шкала времени.
      </Text>

      <section>
        <Group justify="space-between" mb="md">
          <Title order={2}>Типы встреч</Title>
          <Button variant="light" onClick={() => setFormOpen((v) => !v)}>
            {formOpen ? "Скрыть форму" : "Создать тип встречи"}
          </Button>
        </Group>
        {created && (
          <Alert color="green" mb="md" withCloseButton onClose={() => setCreated(null)}>
            Тип «{created}» создан и доступен гостям.
          </Alert>
        )}
        <Collapse expanded={formOpen} mb="md">
          <MeetingTypeForm onCreate={create} />
        </Collapse>
        {types.length === 0 ? (
          <Text c="dimmed">Типов встреч пока нет — создайте первый по кнопке выше.</Text>
        ) : (
          <Accordion variant="separated" defaultValue={types[0]?.id}>
            {types.map((t) => (
              <Accordion.Item key={t.id} value={t.id}>
                <Accordion.Control>
                  <Group gap="xs">
                    <Badge color={typeColor(t.title)} variant="light">
                      {t.title}
                    </Badge>
                    <Text size="sm" c="dimmed">
                      {t.durationMinutes} мин
                    </Text>
                  </Group>
                </Accordion.Control>
                <Accordion.Panel>
                  <Stack gap={4}>
                    <Text size="sm">{t.description}</Text>
                    <Text size="xs" c="dimmed">
                      Создан {formatCreated(t.createdAt)}
                    </Text>
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion>
        )}
      </section>

      <section>
        <Title order={2} mb="md">
          Предстоящие встречи
        </Title>
        {bookings.length === 0 ? (
          <Text c="dimmed">
            Предстоящих встреч нет. Записи появятся, когда гости забронируют слоты.
          </Text>
        ) : (
          <Timeline active={bookings.length - 1} bulletSize={12} lineWidth={2}>
            {[...bookings]
              // oxlint-disable-next-line unicorn/no-array-sort
              .sort((a, b) => a.start.localeCompare(b.start))
              .map((b) => (
                <Timeline.Item
                  key={b.id}
                  title={`${formatDateTime(b.start)}, ${formatTimeRange(b.start, b.end)} UTC`}
                >
                  <Group gap="xs" mt={4}>
                    <Badge color={typeColor(b.meetingTypeTitle)} variant="light">
                      {b.meetingTypeTitle}
                    </Badge>
                    <Text size="sm">
                      {b.guestName} · {b.guestEmail}
                    </Text>
                  </Group>
                </Timeline.Item>
              ))}
          </Timeline>
        )}
      </section>
    </Stack>
  );
}
