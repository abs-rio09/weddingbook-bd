// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

afterEach(cleanup);

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount((c) => c + 1)}>
      Clicked {count}
    </button>
  );
}

// Proves the DOM test harness (jsdom + Testing Library + user-event + jest-dom) works.
describe("DOM test harness", () => {
  it("renders, queries by role and handles user events", async () => {
    render(<Counter />);
    const button = screen.getByRole("button", { name: "Clicked 0" });
    await userEvent.setup().click(button);
    expect(button).toHaveTextContent("Clicked 1");
  });
});
