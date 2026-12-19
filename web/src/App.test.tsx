import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { App } from "./App";

describe("App", () => {
  it("renders the application shell", () => {
    render(
      <MantineProvider env="test">
        <App />
      </MantineProvider>,
    );

    expect(screen.getByRole("heading", { name: "Booking Calendar" })).toBeInTheDocument();
    expect(screen.getByText("Application shell is ready.")).toBeInTheDocument();
  });
});
