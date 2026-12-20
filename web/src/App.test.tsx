import { MantineProvider } from "@mantine/core";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listMeetingTypes } from "./api/generated";
import { App } from "./App";

vi.mock("./api/generated", () => ({
  listMeetingTypes: vi.fn<typeof import("./api/generated").listMeetingTypes>(),
}));

const mockedListMeetingTypes = vi.mocked(listMeetingTypes);

const EMPTY_RESPONSE = { data: { items: [] }, error: undefined };
const LOAD_ERROR_MESSAGE = "Не удалось выполнить запрос. Попробуйте ещё раз";
const EMPTY_STATE_MESSAGE = "Типов встреч пока нет — загляните позже";

function renderAt(path: string) {
  return render(
    <MantineProvider env="test">
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </MantineProvider>,
  );
}

beforeEach(() => {
  mockedListMeetingTypes.mockReset();
  mockedListMeetingTypes.mockResolvedValue(EMPTY_RESPONSE);
});

afterEach(() => {
  document.title = "";
});

function expectHomeLink() {
  expect(screen.getByRole("link", { name: "На главную" })).toHaveAttribute("href", "/");
}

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

  it("shows a loader while meeting types are loading at /book", () => {
    mockedListMeetingTypes.mockReturnValue(new Promise<never>(() => {}));

    renderAt("/book");

    expect(screen.getByRole("heading", { level: 1, name: "Запись на звонок" })).toBeInTheDocument();
    expect(screen.getByText("Загрузка типов встреч…")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(document.title).toBe("Запись на звонок — Календарь звонков");
  });

  it("shows the empty state at /book when there are no meeting types", async () => {
    renderAt("/book");

    expect(await screen.findByText(EMPTY_STATE_MESSAGE)).toBeInTheDocument();
    expect(screen.getByText("Организатор ещё не опубликовал доступное время")).toBeInTheDocument();
    expectHomeLink();
    expect(document.title).toBe("Запись на звонок — Календарь звонков");
  });

  it("shows the meeting types list at /book when meeting types exist", async () => {
    mockedListMeetingTypes.mockResolvedValue({
      data: {
        items: [
          {
            id: "8f14e45f-ea3d-4f3a-9c2b-1d2e3f4a5b6c",
            title: "Консультация",
            description: "Разбор задачи",
            durationMinutes: 30,
            createdAt: "2026-12-09T10:00:00Z",
          },
        ],
      },
      error: undefined,
    });

    renderAt("/book");

    expect(
      await screen.findByRole("heading", { level: 2, name: "Консультация" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Разбор задачи")).toBeInTheDocument();
    expect(screen.getByText("30 мин")).toBeInTheDocument();
  });

  it("shows a fallback error and retries at /book", async () => {
    const user = userEvent.setup();
    mockedListMeetingTypes.mockResolvedValueOnce({
      data: undefined,
      error: { code: "INTERNAL_ERROR", message: "Внутренняя ошибка сервера" },
    });

    renderAt("/book");

    expect(await screen.findByText(LOAD_ERROR_MESSAGE)).toBeInTheDocument();
    expect(screen.getByText("Ошибка загрузки")).toBeInTheDocument();

    mockedListMeetingTypes.mockResolvedValueOnce(EMPTY_RESPONSE);
    await user.click(screen.getByRole("button", { name: "Повторить" }));

    expect(await screen.findByText(EMPTY_STATE_MESSAGE)).toBeInTheDocument();
    expect(mockedListMeetingTypes).toHaveBeenCalledTimes(2);
  });

  it("shows a fallback error on a network failure at /book", async () => {
    mockedListMeetingTypes.mockRejectedValueOnce(new Error("network unavailable"));

    renderAt("/book");

    expect(await screen.findByText(LOAD_ERROR_MESSAGE)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Повторить" })).toBeInTheDocument();
  });

  it("navigates from the empty state to the home page without a reload", async () => {
    const user = userEvent.setup();
    renderAt("/book");

    await screen.findByText(EMPTY_STATE_MESSAGE);
    await user.click(screen.getByRole("link", { name: "На главную" }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Календарь звонков" }),
      ).toBeInTheDocument();
    });
    expect(document.title).toBe("Календарь звонков");
  });

  it("renders the organizer placeholder at /organizer", () => {
    renderAt("/organizer");

    expect(
      screen.getByRole("heading", { level: 1, name: "Кабинет организатора" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Кабинет организатора скоро появится")).toBeInTheDocument();
    expectHomeLink();
    expect(document.title).toBe("Кабинет организатора — Календарь звонков");
    expect(mockedListMeetingTypes).not.toHaveBeenCalled();
  });

  it("renders the not found page for an unknown path", () => {
    renderAt("/unknown");

    expect(
      screen.getByRole("heading", { level: 1, name: "Страница не найдена" }),
    ).toBeInTheDocument();
    expectHomeLink();
    expect(document.title).toBe("Страница не найдена — Календарь звонков");
    expect(mockedListMeetingTypes).not.toHaveBeenCalled();
  });
});
