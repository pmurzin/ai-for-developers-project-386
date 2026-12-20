import { Anchor, Stack, Text, Title } from "@mantine/core";

type PlaceholderPageProps = {
  title: string;
  description?: string;
};

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <Stack gap="md">
      <Title order={1}>{title}</Title>
      {description ? <Text c="dimmed">{description}</Text> : null}
      <Anchor href="/">На главную</Anchor>
    </Stack>
  );
}
