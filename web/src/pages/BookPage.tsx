import {
  Alert,
  Anchor,
  Button,
  Chip,
  Group,
  Loader,
  Paper,
  Radio,
  SimpleGrid,
  Stack,
  Stepper,
  Text,
  Title,
} from "@mantine/core";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

import {
  getOrganizerProfile,
  listAvailableSlots,
  listMeetingTypes,
  type MeetingType,
  type OrganizerProfile,
  type Slot,
} from "../api/generated";
import { LOAD_ERROR_MESSAGE } from "../messages";

export const BOOK_LOAD_ERROR_MESSAGE = LOAD_ERROR_MESSAGE;

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: MeetingType[]; profile: OrganizerProfile };

type SlotsState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: Slot[] };

const STEP_TYPE = 0;
const STEP_TIME = 1;
const STEP_GUEST = 2;

const WEEKDAY_SHORT = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
const MONTH_SHORT = [
  "янв",
  "фев",
  "мар",
  "апр",
  "мая",
  "июн",
  "июл",
  "авг",
  "сен",
  "окт",
  "ноя",
  "дек",
];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addUtcDays(date: Date, days: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
}

function toDateValue(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function isoWeekday(date: Date): number {
  const weekday = date.getUTCDay();
  return weekday === 0 ? 7 : weekday;
}

function dayLabel(date: Date): string {
  return `${WEEKDAY_SHORT[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_SHORT[date.getUTCMonth()]}`;
}

function formatUtcTime(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
}

type DayOption = {
  value: string;
  label: string;
  disabled: boolean;
};

type SlotRequest = {
  meetingTypeId: string;
  day: string;
};

function buildDays(profile: OrganizerProfile): DayOption[] {
  const today = startOfUtcDay(new Date());
  return Array.from({ length: profile.windowDays }, (_, index) => {
    const date = addUtcDays(today, index);
    return {
      value: toDateValue(date),
      label: dayLabel(date),
      disabled: !profile.workingDays.includes(isoWeekday(date)),
    };
  });
}

type BookingWizardProps = {
  profile: OrganizerProfile;
  items: MeetingType[];
};

function BookingWizard({ profile, items }: BookingWizardProps) {
  const [step, setStep] = useState(STEP_TYPE);
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [slotsState, setSlotsState] = useState<SlotsState>({ status: "idle" });
  const [slotRequest, setSlotRequest] = useState<SlotRequest | null>(null);

  const days = useMemo<DayOption[]>(() => buildDays(profile), [profile]);

  useEffect(() => {
    const request = slotRequest;
    if (!request) {
      return;
    }

    let cancelled = false;

    async function load(meetingTypeId: string, day: string) {
      try {
        const result = await listAvailableSlots({
          path: { meetingTypeId },
          query: { from: day, to: day },
        });
        if (cancelled) {
          return;
        }
        if (result.error || !result.data) {
          setSlotsState({ status: "error" });
          return;
        }
        setSlotsState({ status: "ready", items: result.data.items });
      } catch {
        if (!cancelled) {
          setSlotsState({ status: "error" });
        }
      }
    }

    void load(request.meetingTypeId, request.day);
    return () => {
      cancelled = true;
    };
  }, [slotRequest]);

  function resetSlots() {
    setSelectedDay(null);
    setSelectedSlot(null);
    setSlotsState({ status: "idle" });
    setSlotRequest(null);
  }

  function goToTimeStep() {
    if (!selectedTypeId) {
      return;
    }
    resetSlots();
    setStep(STEP_TIME);
  }

  function backToTypeStep() {
    resetSlots();
    setStep(STEP_TYPE);
  }

  function handleTypeChange(value: string) {
    setSelectedTypeId(value || null);
    resetSlots();
  }

  function handleDayChange(value: string) {
    if (!value || !selectedTypeId) {
      return;
    }
    setSelectedDay(value);
    setSelectedSlot(null);
    setSlotsState({ status: "loading" });
    setSlotRequest({ meetingTypeId: selectedTypeId, day: value });
  }

  function retrySlots() {
    if (!slotRequest) {
      return;
    }
    setSlotsState({ status: "loading" });
    setSlotRequest({ ...slotRequest });
  }

  return (
    <Stepper active={step} allowNextStepsSelect={false}>
      <Stepper.Step label="Тип встречи">
        <Stack gap="md" pt="md">
          <Radio.Group value={selectedTypeId} onChange={handleTypeChange}>
            <Stack gap="sm">
              {items.map((item) => (
                <Paper key={item.id} withBorder p="md" radius="md">
                  <Radio
                    value={item.id}
                    label={
                      <Stack gap={4}>
                        <Title order={2} size="h3">
                          {item.title}
                        </Title>
                        <Text>{item.description}</Text>
                        <Text size="sm" c="dimmed">
                          {item.durationMinutes} мин
                        </Text>
                      </Stack>
                    }
                  />
                </Paper>
              ))}
            </Stack>
          </Radio.Group>
          <Group justify="flex-end">
            <Button onClick={goToTimeStep} disabled={!selectedTypeId}>
              Далее
            </Button>
          </Group>
        </Stack>
      </Stepper.Step>

      <Stepper.Step label="Дата и время">
        <Stack gap="md" pt="md">
          <Stack gap="xs">
            <Text fw={600}>Дата (UTC)</Text>
            <Chip.Group value={selectedDay} onChange={handleDayChange}>
              <Group gap="xs" wrap="nowrap" style={{ overflowX: "auto", paddingBottom: 4 }}>
                {days.map((day) => (
                  <Chip key={day.value} value={day.value} disabled={day.disabled}>
                    {day.label}
                  </Chip>
                ))}
              </Group>
            </Chip.Group>
          </Stack>

          {!selectedDay ? (
            <Text c="dimmed">Выберите день, чтобы увидеть свободные слоты</Text>
          ) : (
            <Stack gap="xs">
              <Text fw={600}>Время (UTC)</Text>
              {slotsState.status === "loading" ? (
                <Group component="output" gap="sm">
                  <Loader size="sm" />
                  <Text c="dimmed">Загрузка слотов…</Text>
                </Group>
              ) : null}
              {slotsState.status === "error" ? (
                <Alert color="red" title="Ошибка загрузки">
                  <Stack gap="sm" align="flex-start">
                    <Text>{LOAD_ERROR_MESSAGE}</Text>
                    <Button variant="light" onClick={retrySlots}>
                      Повторить
                    </Button>
                  </Stack>
                </Alert>
              ) : null}
              {slotsState.status === "ready" ? (
                <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
                  {slotsState.items.map((slot) => {
                    const selected = selectedSlot?.start === slot.start;
                    return (
                      <Button
                        key={slot.start}
                        variant={selected ? "filled" : "light"}
                        aria-pressed={selected}
                        onClick={() => setSelectedSlot(slot)}
                      >
                        {formatUtcTime(slot.start)}
                      </Button>
                    );
                  })}
                </SimpleGrid>
              ) : null}
            </Stack>
          )}

          <Group justify="space-between">
            <Button variant="default" onClick={backToTypeStep}>
              Назад
            </Button>
            <Button onClick={() => setStep(STEP_GUEST)} disabled={!selectedSlot}>
              Далее
            </Button>
          </Group>
        </Stack>
      </Stepper.Step>

      <Stepper.Step label="Данные гостя">
        <Stack gap="md" pt="md">
          <Text c="dimmed">Шаг «Данные гостя» появится в следующем обновлении.</Text>
          <Group>
            <Button variant="default" onClick={() => setStep(STEP_TIME)}>
              Назад
            </Button>
          </Group>
        </Stack>
      </Stepper.Step>

      <Stepper.Step label="Подтверждение">
        <Stack gap="md" pt="md">
          <Text c="dimmed">Шаг «Подтверждение» появится в следующем обновлении.</Text>
          <Group>
            <Button variant="default" onClick={() => setStep(STEP_GUEST)}>
              Назад
            </Button>
          </Group>
        </Stack>
      </Stepper.Step>
    </Stepper>
  );
}

export function BookPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load(request: number) {
      try {
        const [profileResult, typesResult] = await Promise.all([
          getOrganizerProfile(),
          listMeetingTypes(),
        ]);
        if (cancelled || request !== attempt) {
          return;
        }
        if (profileResult.error || !profileResult.data || typesResult.error || !typesResult.data) {
          setState({ status: "error" });
          return;
        }
        setState({
          status: "ready",
          items: typesResult.data.items,
          profile: profileResult.data,
        });
      } catch {
        if (!cancelled && request === attempt) {
          setState({ status: "error" });
        }
      }
    }

    void load(attempt);
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  return (
    <Stack gap="lg">
      <Title order={1}>Запись на звонок</Title>

      {state.status === "loading" ? (
        <Group component="output" gap="sm">
          <Loader size="sm" />
          <Text c="dimmed">Загрузка типов встреч…</Text>
        </Group>
      ) : null}

      {state.status === "error" ? (
        <Alert color="red" title="Ошибка загрузки">
          <Stack gap="sm" align="flex-start">
            <Text>{BOOK_LOAD_ERROR_MESSAGE}</Text>
            <Button variant="light" onClick={retry}>
              Повторить
            </Button>
          </Stack>
        </Alert>
      ) : null}

      {state.status === "ready" && state.items.length === 0 ? (
        <Paper withBorder p="lg" radius="md">
          <Stack gap="sm" align="flex-start">
            <Text fw={600}>Типов встреч пока нет — загляните позже</Text>
            <Text c="dimmed">Организатор ещё не опубликовал доступное время</Text>
            <Anchor component={Link} to="/">
              На главную
            </Anchor>
          </Stack>
        </Paper>
      ) : null}

      {state.status === "ready" && state.items.length > 0 ? (
        <BookingWizard profile={state.profile} items={state.items} />
      ) : null}
    </Stack>
  );
}
