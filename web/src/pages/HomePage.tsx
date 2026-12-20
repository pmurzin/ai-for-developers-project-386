import { Anchor, Button, Group, List, Paper, Stack, Text, Title } from "@mantine/core";

export function HomePage() {
  return (
    <Stack gap="xl">
      <Stack gap="sm">
        <Title order={1}>Календарь звонков</Title>
        <Text size="lg" c="dimmed">
          Опубликуйте свободное время и дайте гостям записаться на звонок без регистрации.
        </Text>
      </Stack>

      <Paper withBorder p="md" radius="md">
        <Stack gap="sm">
          <Title order={2} size="h3">
            Как это работает
          </Title>
          <List spacing="xs">
            <List.Item>Организатор создаёт тип встречи</List.Item>
            <List.Item>Гость выбирает свободный слот</List.Item>
            <List.Item>Бронь появляется в списке организатора</List.Item>
          </List>
        </Stack>
      </Paper>

      <Group>
        <Button component="a" href="/book">
          Записаться на звонок
        </Button>
        <Anchor href="/organizer">Я организатор</Anchor>
      </Group>
    </Stack>
  );
}
