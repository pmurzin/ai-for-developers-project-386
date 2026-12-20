import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { App } from "./App";

function renderAt(path: string) {
  window.history.replaceState({}, "", path);
  return render(
    <MantineProvider env="test">
      <App />
    </MantineProvider>,
  );
}

afterEach(() => {
  window.history.replaceState({}, "", "/");
  document.title = "";
});

describe("App", () => {
  it("renders the landing page at /", () => {
    renderAt("/");

    expect(
      screen.getByRole("heading", { level: 1, name: "Календарь звонков" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Опубликуйте свободное время и дайте гостям записаться на звонок без регистрации.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Как это работает" })).toBeInTheDocument();
    expect(screen.getByText("Организатор создаёт тип встречи")).toBeInTheDocument();
    expect(screen.getByText("Гость выбирает свободный слот")).toBeInTheDocument();
    expect(screen.getByText("Бронь появляется в списке организатора")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Записаться на звонок" })).toHaveAttribute(
      "href",
      "/book",
    );
    expect(screen.getByRole("link", { name: "Я организатор" })).toHaveAttribute(
      "href",
      "/organizer",
    );
    expect(document.title).toBe("Календарь звонков");
  });

  it("renders the booking placeholder at /book", () => {
    renderAt("/book");

    expect(screen.getByRole("heading", { level: 1, name: "Запись на звонок" })).toBeInTheDocument();
    expect(screen.getByText("Страница записи скоро появится")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "На главную" })).toHaveAttribute("href", "/");
    expect(document.title).toBe("Запись на звонок — Календарь звонков");
  });

  it("renders the organizer placeholder at /organizer", () => {
    renderAt("/organizer");

    expect(
      screen.getByRole("heading", { level: 1, name: "Кабинет организатора" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Кабинет организатора скоро появится")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "На главную" })).toHaveAttribute("href", "/");
    expect(document.title).toBe("Кабинет организатора — Календарь звонков");
  });

  it("renders the not found page for an unknown path", () => {
    renderAt("/unknown");

    expect(
      screen.getByRole("heading", { level: 1, name: "Страница не найдена" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "На главную" })).toHaveAttribute("href", "/");
    expect(document.title).toBe("Страница не найдена — Календарь звонков");
  });
});
