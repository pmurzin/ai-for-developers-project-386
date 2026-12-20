// PROTOTYPE: мелкие общие части вариантов (форма гостя, сводка, подтверждение).
import { Button, Paper, Stack, Text, TextInput } from "@mantine/core";
import { useState } from "react";

import type { Booking, MeetingType } from "./stub";
import { longDayLabel, timeLabel } from "./stub";

type GuestFormProps = {
  submitting: boolean;
  onSubmit: (name: string, email: string) => void;
  submitLabel?: string;
};

export function GuestForm({
  submitting,
  onSubmit,
  submitLabel = "Подтвердить бронь",
}: GuestFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  const submit = () => {
    const next: { name?: string; email?: string } = {};
    if (!name.trim()) next.name = "Укажите имя гостя";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Укажите корректный email";
    setErrors(next);
    if (Object.keys(next).length === 0) onSubmit(name.trim(), email.trim());
  };

  return (
    <Stack gap="sm">
      <TextInput
        label="Имя"
        placeholder="Иван"
        value={name}
        error={errors.name}
        onChange={(e) => {
          setName(e.currentTarget.value);
          setErrors((prev) => ({ ...prev, name: undefined }));
        }}
      />
      <TextInput
        label="Email"
        placeholder="ivan@example.com"
        value={email}
        error={errors.email}
        onChange={(e) => {
          setEmail(e.currentTarget.value);
          setErrors((prev) => ({ ...prev, email: undefined }));
        }}
      />
      <Button loading={submitting} onClick={submit}>
        {submitLabel}
      </Button>
    </Stack>
  );
}

type SelectionSummaryProps = {
  type: MeetingType;
  day: string;
  start: string;
  end: string;
};

export function SelectionSummary({ type, day, start, end }: SelectionSummaryProps) {
  return (
    <Paper withBorder p="sm" radius="md" bg="gray.0">
      <Stack gap={4}>
        <Text fw={600}>{type.title}</Text>
        <Text size="sm">
          {longDayLabel(day)}, {timeLabel(start)}–{timeLabel(end)} UTC
        </Text>
        <Text size="sm" c="dimmed">
          Длительность: {type.durationMinutes} минут
        </Text>
      </Stack>
    </Paper>
  );
}

export function ConfirmationDetails({ booking }: { booking: Booking }) {
  return (
    <Stack gap={4}>
      <Text fw={600}>{booking.meetingTypeTitle}</Text>
      <Text size="sm">
        {longDayLabel(booking.start.slice(0, 10))}, {timeLabel(booking.start)}–
        {timeLabel(booking.end)} UTC
      </Text>
      <Text size="sm">
        {booking.guestName} · {booking.guestEmail}
      </Text>
    </Stack>
  );
}
