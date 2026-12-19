import { Badge, Container, Group, Paper, Stack, Text, Title } from "@mantine/core";

export function App() {
  return (
    <Container size="sm" py="xl">
      <Stack gap="md">
        <Group justify="space-between">
          <Title order={1}>Booking Calendar</Title>
          <Badge variant="light">Scaffold</Badge>
        </Group>
        <Paper withBorder p="md" radius="md">
          <Text c="dimmed">Application shell is ready.</Text>
        </Paper>
      </Stack>
    </Container>
  );
}
