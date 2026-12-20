import { Alert, Anchor, Button, Group, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import { listMeetingTypes, type MeetingType } from "../api/generated";
import { LOAD_ERROR_MESSAGE } from "../messages";

export const BOOK_LOAD_ERROR_MESSAGE = LOAD_ERROR_MESSAGE;

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: MeetingType[] };

export function BookPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load(request: number) {
      try {
        const result = await listMeetingTypes();
        if (cancelled || request !== attempt) {
          return;
        }
        if (result.error || !result.data) {
          setState({ status: "error" });
          return;
        }
        setState({ status: "ready", items: result.data.items });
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
        <Stack gap="md">
          {state.items.map((item) => (
            <Paper key={item.id} withBorder p="md" radius="md">
              <Stack gap={4}>
                <Title order={2}>{item.title}</Title>
                <Text>{item.description}</Text>
                <Text size="sm" c="dimmed">
                  {item.durationMinutes} мин
                </Text>
              </Stack>
            </Paper>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
}
