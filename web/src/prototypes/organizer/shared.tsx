// PROTOTYPE: общая форма создания типа встречи для вариантов кабинета.
import { Button, NumberInput, Stack, Textarea, TextInput } from "@mantine/core";
import { useState } from "react";

export type NewMeetingType = {
  title: string;
  description: string;
  durationMinutes: number;
};

type MeetingTypeFormProps = {
  onCreate: (value: NewMeetingType) => void;
};

export function MeetingTypeForm({ onCreate }: MeetingTypeFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState<number | string>(30);
  const [errors, setErrors] = useState<{ title?: string; description?: string; duration?: string }>(
    {},
  );

  const submit = () => {
    const next: typeof errors = {};
    if (!title.trim()) next.title = "Укажите название";
    if (!description.trim()) next.description = "Укажите описание";
    const value = Number(duration);
    if (!Number.isInteger(value) || value < 15 || value > 240 || value % 15 !== 0) {
      next.duration = "Длительность — от 15 до 240 минут, кратно 15";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onCreate({ title: title.trim(), description: description.trim(), durationMinutes: value });
    setTitle("");
    setDescription("");
    setDuration(30);
  };

  return (
    <Stack gap="sm">
      <TextInput
        label="Название"
        placeholder="Консультация"
        value={title}
        error={errors.title}
        onChange={(e) => {
          setTitle(e.currentTarget.value);
          setErrors((prev) => ({ ...prev, title: undefined }));
        }}
      />
      <Textarea
        label="Описание"
        placeholder="Разбор задачи"
        value={description}
        error={errors.description}
        onChange={(e) => {
          setDescription(e.currentTarget.value);
          setErrors((prev) => ({ ...prev, description: undefined }));
        }}
      />
      <NumberInput
        label="Длительность, минуты"
        description="От 15 до 240, кратно 15"
        min={15}
        max={240}
        step={15}
        value={duration}
        error={errors.duration}
        onChange={(value) => {
          setDuration(value);
          setErrors((prev) => ({ ...prev, duration: undefined }));
        }}
      />
      <Button onClick={submit}>Создать тип встречи</Button>
    </Stack>
  );
}
