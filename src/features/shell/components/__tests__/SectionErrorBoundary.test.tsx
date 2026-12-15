import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SectionError, SectionErrorBoundary } from "../SectionErrorBoundary";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

function Throws(): never {
  throw new Error("store read failed");
}

describe("SectionErrorBoundary", () => {
  it("renders its children when nothing throws", () => {
    render(
      <SectionErrorBoundary title="Financial overview">
        <p>Overview content</p>
      </SectionErrorBoundary>,
    );

    expect(screen.getByText("Overview content")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("replaces only its children with a titled section error", () => {
    render(
      <main>
        <h1>Invoice dashboard</h1>
        <SectionErrorBoundary title="Recent invoices">
          <Throws />
        </SectionErrorBoundary>
      </main>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Invoice dashboard" }),
    ).toBeInTheDocument();
    const section = screen.getByRole("region", { name: "Recent invoices" });
    expect(section).toContainElement(screen.getByRole("alert"));
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("SectionError", () => {
  it("keeps the section title as an h2 and shows an alert", () => {
    render(<SectionError title="Financial overview" error={new Error("boom")} retry={vi.fn()} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Financial overview" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't load this section.");
  });

  it("does not show the error message to users", () => {
    render(
      <SectionError title="Overview" error={new Error("secret detail")} retry={vi.fn()} />,
    );
    expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument();
  });

  it("calls retry when Try again is pressed", async () => {
    const retry = vi.fn();
    render(<SectionError title="Overview" error={new Error("boom")} retry={retry} />);

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("logs the error", () => {
    const error = new Error("boom");
    render(<SectionError title="Overview" error={error} retry={vi.fn()} />);
    expect(console.error).toHaveBeenCalledWith(error);
  });
});
