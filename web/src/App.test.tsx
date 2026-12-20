import { MantineProvider } from "@mantine/core";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMeetingType, getOrganizerProfile, listMeetingTypes } from "./api/generated";
import type { MeetingType, OrganizerProfile } from "./api/generated";
import { App } from "./App";

vi.mock("./api/generated", () => ({
  listMeetingTypes: vi.fn<typeof import("./api/generated").listMeetingTypes>(),
  getOrganizerProfile: vi.fn<typeof import("./api/generated").getOrganizerProfile>(),
  createMeetingType: vi.fn<typeof import("./api/generated").createMeetingType>(),
}));

const mockedListMeetingTypes = vi.mocked(listMeetingTypes);
const mockedGetOrganizerProfile = vi.mocked(getOrganizerProfile);
const mockedCreateMeetingType = vi.mocked(createMeetingType);

const EMPTY_RESPONSE = { data: { items: [] }, error: undefined };
const LOAD_ERROR_MESSAGE = "Не удалось выполнить запрос. Попробуйте ещё раз";
const EMPTY_STATE_MESSAGE = "Типов встреч пока нет — загляните позже";

const DEFAULT_PROFILE: OrganizerProfile = {
  timezone: "UTC",
  workingDays: [1, 2, 3, 4, 5],
  workStart: "09:00",
  workEnd: "17:00",
  slotStepMinutes: 30,
  windowDays: 14,
  minDurationMinutes: 15,
  maxDurationMinutes: 240,
  durationStepMinutes: 15,
};
const PROFILE_RESPONSE = { data: DEFAULT_PROFILE, error: undefined };

const CONSULTATION: MeetingType = {
  id: "8f14e45f-ea3d-4f3a-9c2b-1d2e3f4a5b6c",
  title: "Консультация",
  description: "Разбор задачи",
  durationMinutes: 30,
  createdAt: "2026-12-09T10:00:00Z",
};

function renderAt(path: string) {
  return render(
    <MantineProvider env="test">
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </MantineProvider>,
  );
}

function mockResolvedReady() {
  mockedGetOrganizerProfile.mockResolvedValueOnce(PROFILE_RESPONSE);
  mockedListMeetingTypes.mockResolvedValueOnce(EMPTY_RESPONSE);
}

beforeEach(() => {
  mockedListMeetingTypes.mockReset();
  mockedListMeetingTypes.mockResolvedValue(EMPTY_RESPONSE);
  mockedGetOrganizerProfile.mockReset();
  mockedGetOrganizerProfile.mockResolvedValue(PROFILE_RESPONSE);
  mockedCreateMeetingType.mockReset();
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

  it("renders the organizer cabinet tabs and empty states at /organizer", async () => {
    const user = userEvent.setup();
    renderAt("/organizer");

    expect(
      screen.getByRole("heading", { level: 1, name: "Кабинет организатора" }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Кабинет организатора — Календарь звонков");

    expect(
      await screen.findByText(
        "Типов встреч пока нет — создайте первый, чтобы гости могли записаться",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Типы встреч" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Предстоящие встречи" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Создать тип встречи" })).toBeInTheDocument();
    expect(mockedGetOrganizerProfile).toHaveBeenCalledTimes(1);
    expect(mockedListMeetingTypes).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("tab", { name: "Предстоящие встречи" }));
    expect(
      screen.getByText("Предстоящих встреч нет. Записи появятся, когда гости забронируют слоты"),
    ).toBeInTheDocument();
  });

  it("shows meeting types in creation order at /organizer without ids", async () => {
    const items: MeetingType[] = [
      {
        id: "11111111-1111-4111-8111-111111111111",
        title: "Знакомство",
        description: "Короткий звонок",
        durationMinutes: 15,
        createdAt: "2026-12-10T09:00:00Z",
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        title: "Консультация",
        description: "Разбор задачи",
        durationMinutes: 30,
        createdAt: "2026-12-12T14:30:00Z",
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        title: "Глубокий разбор",
        description: "Архитектура и код-ревью",
        durationMinutes: 60,
        createdAt: "2026-12-15T11:45:00Z",
      },
    ];
    mockedListMeetingTypes.mockResolvedValue({ data: { items }, error: undefined });

    renderAt("/organizer");

    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(items.length + 1);
    items.forEach((item, index) => {
      const row = rows[index + 1];
      expect(within(row).getByText(item.title)).toBeInTheDocument();
      expect(within(row).getByText(item.description)).toBeInTheDocument();
      expect(within(row).getByText(`${item.durationMinutes} мин`)).toBeInTheDocument();
      expect(row).not.toHaveTextContent(item.id);
    });
    expect(screen.queryByText(items[0].id)).not.toBeInTheDocument();
  });

  it("validates the meeting type form inline and keeps entered values", async () => {
    const user = userEvent.setup();
    renderAt("/organizer");

    await screen.findByText(
      "Типов встреч пока нет — создайте первый, чтобы гости могли записаться",
    );
    await user.click(screen.getByRole("button", { name: "Создать тип встречи" }));

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Создать тип встречи" }));
    expect(within(dialog).getByText("Укажите название")).toBeInTheDocument();
    expect(within(dialog).getByText("Укажите описание")).toBeInTheDocument();

    const titleInput = within(dialog).getByLabelText("Название");
    const descriptionInput = within(dialog).getByLabelText("Описание");
    const durationInput = within(dialog).getByLabelText("Длительность, минуты");
    await user.type(titleInput, "  Консультация  ");
    await user.type(descriptionInput, "Разбор задачи");
    await user.clear(durationInput);
    await user.type(durationInput, "20");
    await user.click(within(dialog).getByRole("button", { name: "Создать тип встречи" }));

    expect(
      within(dialog).getByText("Длительность — от 15 до 240 минут, кратно 15"),
    ).toBeInTheDocument();
    expect(titleInput).toHaveValue("  Консультация  ");
    expect(descriptionInput).toHaveValue("Разбор задачи");
    expect(durationInput).toHaveValue("20");
    expect(mockedCreateMeetingType).not.toHaveBeenCalled();
  });

  it("creates a meeting type, closes the modal and shows a success alert", async () => {
    const user = userEvent.setup();
    const created: MeetingType = {
      id: "44444444-4444-4444-8444-444444444444",
      title: "Стратегия",
      description: "План развития",
      durationMinutes: 60,
      createdAt: "2026-12-20T12:00:00Z",
    };
    mockedListMeetingTypes.mockResolvedValue({ data: { items: [CONSULTATION] }, error: undefined });
    mockedCreateMeetingType.mockResolvedValue({ data: created, error: undefined });

    renderAt("/organizer");

    await screen.findByText("Разбор задачи");
    await user.click(screen.getByRole("button", { name: "Создать тип встречи" }));

    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Название"), "  Стратегия  ");
    await user.type(within(dialog).getByLabelText("Описание"), "  План развития  ");
    const durationInput = within(dialog).getByLabelText("Длительность, минуты");
    await user.clear(durationInput);
    await user.type(durationInput, "60");
    await user.click(within(dialog).getByRole("button", { name: "Создать тип встречи" }));

    expect(mockedCreateMeetingType).toHaveBeenCalledWith({
      body: {
        title: "Стратегия",
        description: "План развития",
        durationMinutes: 60,
      },
    });
    expect(await screen.findByText("Тип встречи создан")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(within(rows[1]).getByText("Консультация")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Стратегия")).toBeInTheDocument();
  });

  it("keeps the form values and shows the server error when creation fails", async () => {
    const user = userEvent.setup();
    mockedCreateMeetingType.mockResolvedValue({
      data: undefined,
      error: { code: "VALIDATION_ERROR", message: "Укажите название" },
    });

    renderAt("/organizer");
    await screen.findByText(
      "Типов встреч пока нет — создайте первый, чтобы гости могли записаться",
    );
    await user.click(screen.getByRole("button", { name: "Создать тип встречи" }));

    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Название"), "Консультация");
    await user.type(within(dialog).getByLabelText("Описание"), "Разбор задачи");
    await user.click(within(dialog).getByRole("button", { name: "Создать тип встречи" }));

    expect(await within(dialog).findByText("Укажите название")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Название")).toHaveValue("Консультация");
    expect(within(dialog).getByLabelText("Описание")).toHaveValue("Разбор задачи");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByText("Тип встречи создан")).not.toBeInTheDocument();
  });

  it("uses calendar params from the organizer profile in the form", async () => {
    const user = userEvent.setup();
    const customProfile: OrganizerProfile = {
      ...DEFAULT_PROFILE,
      minDurationMinutes: 30,
      maxDurationMinutes: 120,
      durationStepMinutes: 30,
    };
    mockedGetOrganizerProfile.mockResolvedValue({ data: customProfile, error: undefined });

    renderAt("/organizer");
    await screen.findByText(
      "Типов встреч пока нет — создайте первый, чтобы гости могли записаться",
    );
    await user.click(screen.getByRole("button", { name: "Создать тип встречи" }));

    const dialog = await screen.findByRole("dialog");
    const durationInput = within(dialog).getByLabelText("Длительность, минуты");
    expect(within(dialog).getByText("От 30 до 120, кратно 30")).toBeInTheDocument();
    expect(durationInput).toHaveValue("30");

    await user.type(within(dialog).getByLabelText("Название"), "Консультация");
    await user.type(within(dialog).getByLabelText("Описание"), "Разбор задачи");
    await user.clear(durationInput);
    await user.type(durationInput, "45");
    await user.click(within(dialog).getByRole("button", { name: "Создать тип встречи" }));
    expect(
      within(dialog).getByText("Длительность — от 30 до 120 минут, кратно 30"),
    ).toBeInTheDocument();
  });

  it("shows a fallback error and retries loading the organizer cabinet", async () => {
    const user = userEvent.setup();
    mockedGetOrganizerProfile.mockResolvedValueOnce({ data: undefined, error: new Error("boom") });

    renderAt("/organizer");

    expect(await screen.findByText(LOAD_ERROR_MESSAGE)).toBeInTheDocument();
    expect(screen.getByText("Ошибка загрузки")).toBeInTheDocument();

    mockResolvedReady();
    await user.click(screen.getByRole("button", { name: "Повторить" }));

    expect(
      await screen.findByText(
        "Типов встреч пока нет — создайте первый, чтобы гости могли записаться",
      ),
    ).toBeInTheDocument();
    expect(mockedGetOrganizerProfile).toHaveBeenCalledTimes(2);
    expect(mockedListMeetingTypes).toHaveBeenCalledTimes(2);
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
