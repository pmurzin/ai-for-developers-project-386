import { Container } from "@mantine/core";
import { type ReactNode, useEffect } from "react";

import { APP_NAME } from "./appMeta";
import { HomePage } from "./pages/HomePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { OrganizerPrototype } from "./prototypes/organizer/OrganizerPrototype";

type ResolvedPage = {
  title: string;
  content: ReactNode;
  wide?: boolean;
};

function placeholderPage(title: string, description?: string): ResolvedPage {
  return {
    title: `${title} — ${APP_NAME}`,
    content: <PlaceholderPage title={title} description={description} />,
  };
}

function resolvePage(pathname: string): ResolvedPage {
  switch (pathname) {
    case "/":
      return { title: APP_NAME, content: <HomePage /> };
    case "/book":
      return placeholderPage("Запись на звонок", "Страница записи скоро появится");
    case "/organizer": {
      // PROTOTYPE: /organizer?variant=A|B|C в dev-режиме показывает варианты кабинета.
      const variant = new URLSearchParams(window.location.search).get("variant");
      if (import.meta.env.DEV && variant) {
        return {
          title: `Кабинет организатора — ${APP_NAME}`,
          content: <OrganizerPrototype initialVariant={variant} />,
          wide: true,
        };
      }
      return placeholderPage("Кабинет организатора", "Кабинет организатора скоро появится");
    }
    default:
      return placeholderPage("Страница не найдена");
  }
}

export function App() {
  const page = resolvePage(window.location.pathname);

  useEffect(() => {
    document.title = page.title;
  }, [page.title]);

  return (
    <Container size={page.wide ? "xl" : "sm"} py="xl">
      {page.content}
    </Container>
  );
}
