import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InvoiceFilters } from "../../types";
import { SEARCH_DEBOUNCE_MS, SearchInput } from "../SearchInput";

// next/form needs the App Router; a plain form keeps the same markup and
// exposes Next's navigation options as data attributes for assertions.
vi.mock("next/form", () => ({
  default: ({
    replace,
    scroll,
    ...props
  }: React.ComponentProps<"form"> & { replace?: boolean; scroll?: boolean }) => (
    <form {...props} data-replace={String(replace)} data-scroll={String(scroll)} />
  ),
}));

let submit: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.useFakeTimers();
  submit = vi.spyOn(HTMLFormElement.prototype, "requestSubmit").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const NO_FILTERS: InvoiceFilters = { query: "", status: "all" };

function type(text: string) {
  fireEvent.change(screen.getByRole("searchbox", { name: "Search invoices" }), {
    target: { value: text },
  });
}

describe("SearchInput", () => {
  it("is a labelled search box in a GET form to /invoices", () => {
    render(<SearchInput filters={{ query: "acme", status: "all" }} />);

    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("action", "/invoices");
    expect(screen.getByRole("searchbox", { name: "Search invoices" })).toHaveAttribute(
      "name",
      "q",
    );
  });

  it("replaces the history entry and keeps the scroll position when searching", () => {
    render(<SearchInput filters={NO_FILTERS} />);
    const form = screen.getByRole("search");

    expect(form).toHaveAttribute("data-replace", "true");
    expect(form).toHaveAttribute("data-scroll", "false");
  });

  it("shows the current query", () => {
    render(<SearchInput filters={{ query: "acme", status: "all" }} />);
    expect(screen.getByRole("searchbox")).toHaveValue("acme");
  });

  it("keeps the current status in a hidden field, and leaves it out for All", () => {
    const { container, rerender } = render(
      <SearchInput filters={{ query: "", status: "overdue" }} />,
    );
    expect(container.querySelector('input[name="status"]')).toHaveValue("overdue");

    rerender(<SearchInput filters={NO_FILTERS} />);
    expect(container.querySelector('input[name="status"]')).toBeNull();
  });

  it("submits once, after typing has paused", () => {
    render(<SearchInput filters={NO_FILTERS} />);

    type("n");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 50));
    type("no");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 50));
    type("nor");
    expect(submit).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(submit).toHaveBeenCalledOnce();
  });

  it("cancels the pending search when the form is submitted directly", () => {
    render(<SearchInput filters={NO_FILTERS} />);

    type("acme");
    fireEvent.submit(screen.getByRole("search"));
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2));
    expect(submit).not.toHaveBeenCalled();
  });

  it("cancels the pending search when it unmounts or is hidden", () => {
    const { unmount } = render(<SearchInput filters={NO_FILTERS} />);

    type("acme");
    unmount();
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2));
    expect(submit).not.toHaveBeenCalled();
  });

  it("keeps the typed text, spaces included, when the URL catches up", () => {
    const { rerender } = render(<SearchInput filters={NO_FILTERS} />);

    type("acme ");
    fireEvent.submit(screen.getByRole("search"));
    rerender(<SearchInput filters={{ query: "acme", status: "all" }} />);
    expect(screen.getByRole("searchbox")).toHaveValue("acme ");
  });

  it("keeps typing that continued while a submitted search was loading", () => {
    const { rerender } = render(<SearchInput filters={NO_FILTERS} />);

    type("blue");
    fireEvent.submit(screen.getByRole("search"));
    type("blueb");
    rerender(<SearchInput filters={{ query: "blue", status: "all" }} />);

    expect(screen.getByRole("searchbox")).toHaveValue("blueb");
  });

  it("leaves an empty search out of the submitted form", () => {
    render(<SearchInput filters={{ query: "acme", status: "all" }} />);
    const box = screen.getByRole("searchbox");
    expect(box).toHaveAttribute("name", "q");

    type("   ");
    expect(box).not.toHaveAttribute("name");
  });

  it("follows the URL when the query is cleared elsewhere", () => {
    const { rerender } = render(<SearchInput filters={{ query: "acme", status: "all" }} />);

    rerender(<SearchInput filters={NO_FILTERS} />);
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });
});
