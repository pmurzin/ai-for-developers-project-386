// PROTOTYPE: вариант B — одна страница с секциями: типы карточками + форма всегда справа, встречи лентой по дням.
import { Alert, Badge, Grid, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { useState } from "react";

import { MeetingTypeForm } from "./shared";
import type { NewMeetingType } from "./shared";
import type { Booking, MeetingType } from "./stub";
import { formatDay, formatTimeRange, initialBookings, initialTypes, typeColor } from "./stub";

export function VariantB({ empty }: { empty: boolean }) {
  const [types, setTypes] = useState<MeetingType[]>(() => initialTypes(empty));
  const [bookings] = useState<Booking[]>(() => initialBookings(empty));
  const [created, setCreated] = useState<string | null>(null);

  const create = (value: NewMeetingType) => {
    setTypes((prev) => [
      ...prev,
      { id: `t${prev.length + 1}`, ...value, createdAt: new Date().toISOString() },
    ]);
    setCreated(value.title);
  };

  // oxlint-disable-next-line unicorn/no-array-sort
  const days = [...new Set(bookings.map((b) => b.start.slice(0, 10)))].sort();

  return (
    <Stack gap="xl" pb={80}>
      <Title order={1}>Кабинет организатора</Title>
      <Text size="sm" c="dimmed">
        Вариант B: секции на одной странице, форма всегда видна, встречи сгруппированы по дням.
      </Text>

      <section>
        <Title order={2} mb="md">
          Типы встреч
        </Title>
        {created && (
          <Alert color="green" mb="md" withCloseButton onClose={() => setCreated(null)}>
            Тип «{created}» создан и доступен гостям.
          </Alert>
        )}
        <Grid>
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Stack gap="sm">
              {types.length === 0 && (
                <Text c="dimmed">Типов встреч пока нет — заполните форму справа.</Text>
              )}
              {types.map((t) => (
                <Paper key={t.id} withBorder p="md" radius="md">
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Stack gap={4}>
                      <Group gap="xs">
                        <Badge color={typeColor(t.title)} variant="light">
                          {t.title}
                        </Badge>
                        <Text size="sm" c="dimmed">
                          {t.durationMinutes} мин
                        </Text>
                      </Group>
                      <Text size="sm">{t.description}</Text>
                    </Stack>
                  </Group>
                </Paper>
              ))}
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 5 }}>
            <Paper withBorder p="md" radius="md">
              <Stack gap="sm">
                <Text fw={600}>Новый тип встречи</Text>
                <MeetingTypeForm onCreate={create} />
              </Stack>
            </Paper>
          </Grid.Col>
        </Grid>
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
          <Stack gap="md">
            {days.map((day) => (
              <Stack key={day} gap="xs">
                <Text fw={600} tt="capitalize">
                  {formatDay(`${day}T00:00:00.000Z`)}
                </Text>
                {[...bookings]
                  .filter((b) => b.start.startsWith(day))
                  // oxlint-disable-next-line unicorn/no-array-sort
                  .sort((a, b) => a.start.localeCompare(b.start))
                  .map((b) => (
                    <Paper key={b.id} withBorder p="sm" radius="md">
                      <Group justify="space-between" wrap="nowrap">
                        <Group gap="md">
                          <Text fw={600}>{formatTimeRange(b.start, b.end)}</Text>
                          <Badge color={typeColor(b.meetingTypeTitle)} variant="light">
                            {b.meetingTypeTitle}
                          </Badge>
                        </Group>
                        <Text size="sm">
                          {b.guestName} · {b.guestEmail}
                        </Text>
                      </Group>
                    </Paper>
                  ))}
              </Stack>
            ))}
          </Stack>
        )}
        <Text size="xs" c="dimmed" mt="sm">
          Время указано в UTC. Действий над записями нет: перенос и отмена вне скоупа.
        </Text>
      </section>
    </Stack>
  );
}
