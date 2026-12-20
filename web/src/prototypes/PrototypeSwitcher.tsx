// PROTOTYPE: плавающий переключатель вариантов. Виден только в dev-сборке.
import { Button, Group, Paper, Text } from "@mantine/core";
import { useEffect } from "react";

export type PrototypeVariant = {
  key: string;
  name: string;
};

type PrototypeSwitcherProps = {
  variants: PrototypeVariant[];
  current: string;
  onChange: (key: string) => void;
};

export function PrototypeSwitcher({ variants, current, onChange }: PrototypeSwitcherProps) {
  const index = Math.max(
    0,
    variants.findIndex((v) => v.key === current),
  );

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      const next = variants[(index + direction + variants.length) % variants.length];
      onChange(next.key);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [index, variants, onChange]);

  if (!import.meta.env.DEV) return null;

  const go = (direction: number) => {
    const next = variants[(index + direction + variants.length) % variants.length];
    onChange(next.key);
  };

  return (
    <Paper
      withBorder
      shadow="xl"
      radius="xl"
      p="xs"
      style={{
        position: "fixed",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 1000,
        background: "#1a1b1e",
      }}
    >
      <Group gap="xs" wrap="nowrap">
        <Button variant="subtle" color="gray" size="sm" onClick={() => go(-1)}>
          ←
        </Button>
        <Text size="sm" c="white" style={{ whiteSpace: "nowrap" }}>
          {current} · {variants[index]?.name}
        </Text>
        <Button variant="subtle" color="gray" size="sm" onClick={() => go(1)}>
          →
        </Button>
      </Group>
    </Paper>
  );
}
