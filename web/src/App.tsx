import { Container } from "@mantine/core";
import { type ReactNode, useEffect } from "react";

import { HomePage } from "./pages/HomePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

const PAGE_TITLE = "Календарь звонков";

type Route = {
  title: string;
  content: ReactNode;
};

function resolveRoute(pathname: string): Route {
  switch (pathname) {
    case "/":
      return { title: PAGE_TITLE, content: <HomePage /> };
    case "/book":
      return {
        title: `Запись на звонок — ${PAGE_TITLE}`,
        content: (
          <PlaceholderPage title="Запись на звонок" description="Страница записи скоро появится" />
        ),
      };
    case "/organizer":
      return {
        title: `Кабинет организатора — ${PAGE_TITLE}`,
        content: (
          <PlaceholderPage
            title="Кабинет организатора"
            description="Кабинет организатора скоро появится"
          />
        ),
      };
    default:
      return {
        title: `Страница не найдена — ${PAGE_TITLE}`,
        content: <PlaceholderPage title="Страница не найдена" />,
      };
  }
}

export function App() {
  const route = resolveRoute(window.location.pathname);

  useEffect(() => {
    document.title = route.title;
  }, [route.title]);

  return (
    <Container size="sm" py="xl">
      {route.content}
    </Container>
  );
}
