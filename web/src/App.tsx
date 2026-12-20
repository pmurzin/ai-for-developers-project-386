import { Container } from "@mantine/core";
import { type ReactNode, useEffect } from "react";

import { APP_NAME } from "./appMeta";
import { HomePage } from "./pages/HomePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

type ResolvedPage = {
  title: string;
  content: ReactNode;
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
    case "/organizer":
      return placeholderPage("Кабинет организатора", "Кабинет организатора скоро появится");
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
    <Container size="sm" py="xl">
      {page.content}
    </Container>
  );
}
