// PROTOTYPE: вариант A — вкладки «Типы встреч» / «Предстоящие встречи», форма в модалке, списки таблицами.
import { Alert, Badge, Button, Group, Modal, Stack, Table, Tabs, Text, Title } from "@mantine/core";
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

export function VariantA({ empty }: { empty: boolean }) {
  const [types, setTypes] = useState<MeetingType[]>(() => initialTypes(empty));
  const [bookings] = useState<Booking[]>(() => initialBookings(empty));
  const [modalOpen, setModalOpen] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  const create = (value: NewMeetingType) => {
    setTypes((prev) => [
      ...prev,
      {
        id: `t${prev.length + 1}`,
        ...value,
        createdAt: new Date().toISOString(),
      },
    ]);
    setModalOpen(false);
    setCreated(value.title);
  };

  return (
    <Stack gap="lg" pb={80}>
      <Title order={1}>Кабинет организатора</Title>
      <Text size="sm" c="dimmed">
        Вариант A: вкладки, таблицы, создание типа в модалке. Пустые состояния — ?empty=1.
      </Text>
      {created && (
        <Alert
          color="green"
          title="Тип встречи создан"
          withCloseButton
          onClose={() => setCreated(null)}
        >
          «{created}» доступен гостям на странице записи.
        </Alert>
      )}
      <Tabs defaultValue="types">
        <Tabs.List>
          <Tabs.Tab value="types">Типы встреч ({types.length})</Tabs.Tab>
          <Tabs.Tab value="bookings">Предстоящие встречи ({bookings.length})</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="types" pt="md">
          <Stack gap="md">
            <Group justify="flex-end">
              <Button onClick={() => setModalOpen(true)}>Создать тип встречи</Button>
            </Group>
            {types.length === 0 ? (
              <Text c="dimmed">
                Типов встреч пока нет — создайте первый, чтобы гости могли записаться.
              </Text>
            ) : (
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Название</Table.Th>
                    <Table.Th>Описание</Table.Th>
                    <Table.Th>Длительность</Table.Th>
                    <Table.Th>Создан</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {types.map((t) => (
                    <Table.Tr key={t.id}>
                      <Table.Td>
                        <Badge color={typeColor(t.title)} variant="light">
                          {t.title}
                        </Badge>
                      </Table.Td>
                      <Table.Td>{t.description}</Table.Td>
                      <Table.Td>{t.durationMinutes} мин</Table.Td>
                      <Table.Td>{formatCreated(t.createdAt)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="bookings" pt="md">
          {bookings.length === 0 ? (
            <Text c="dimmed">
              Предстоящих встреч нет. Записи появятся, когда гости забронируют слоты.
            </Text>
          ) : (
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Дата и время (UTC)</Table.Th>
                  <Table.Th>Тип встречи</Table.Th>
                  <Table.Th>Гость</Table.Th>
                  <Table.Th>Email</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {[...bookings]
                  // oxlint-disable-next-line unicorn/no-array-sort
                  .sort((a, b) => a.start.localeCompare(b.start))
                  .map((b) => (
                    <Table.Tr key={b.id}>
                      <Table.Td>
                        {formatDateTime(b.start)}, {formatTimeRange(b.start, b.end)}
                      </Table.Td>
                      <Table.Td>
                        <Badge color={typeColor(b.meetingTypeTitle)} variant="light">
                          {b.meetingTypeTitle}
                        </Badge>
                      </Table.Td>
                      <Table.Td>{b.guestName}</Table.Td>
                      <Table.Td>{b.guestEmail}</Table.Td>
                    </Table.Tr>
                  ))}
              </Table.Tbody>
            </Table>
          )}
        </Tabs.Panel>
      </Tabs>

      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Новый тип встречи"
        centered
      >
        <MeetingTypeForm onCreate={create} />
      </Modal>
    </Stack>
  );
}
