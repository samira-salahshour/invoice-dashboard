import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CreateInvoiceState } from "../../actions";
import { InvoiceForm } from "../InvoiceForm";

const createInvoiceAction = vi.hoisted(() =>
  vi.fn<(previous: CreateInvoiceState, formData: FormData) => Promise<CreateInvoiceState>>(),
);
vi.mock("../../actions", () => ({ createInvoiceAction }));

beforeEach(() => {
  createInvoiceAction.mockReset();
  // jsdom doesn't implement scrolling.
  Element.prototype.scrollIntoView = vi.fn();
});

function renderForm() {
  return render(<InvoiceForm defaultIssueDate="2026-06-01" defaultDueDate="2026-06-15" />);
}

/**
 * An action result the test settles itself. React entangles pending actions
 * across the whole app, so a promise left pending would hold up later tests.
 */
function deferredResult() {
  let settle: (state: CreateInvoiceState) => void = () => {};
  const promise = new Promise<CreateInvoiceState>((resolve) => {
    settle = resolve;
  });
  return { promise, settle: () => act(async () => settle({ errors: {}, attempt: 1 })) };
}

function total() {
  return screen.getByRole("status", { name: "Total" });
}

function lineItems() {
  return screen.getAllByRole("group", { name: /^Line item \d+$/ });
}

async function fillValidInvoice(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Name"), "Harbor & Pine");
  await user.type(screen.getByLabelText("Email"), "a@harbor.example");
  const line = within(lineItems()[0]);
  await user.type(line.getByLabelText("Description"), "Design");
  await user.clear(line.getByLabelText("Quantity"));
  await user.type(line.getByLabelText("Quantity"), "2");
  await user.type(line.getByLabelText("Unit price (€)"), "10.50");
}

describe("InvoiceForm", () => {
  it("has labelled fields, default dates and one line item", () => {
    renderForm();

    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Issue date")).toHaveValue("2026-06-01");
    expect(screen.getByLabelText("Due date")).toHaveValue("2026-06-15");
    expect(screen.getByLabelText("Notes for the client")).toHaveAccessibleDescription(/Optional/);
    expect(lineItems()).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Remove line item 1" })).toBeDisabled();
    expect(total()).toHaveTextContent("€0.00");
  });

  it("updates the line amount and total as you type", async () => {
    const user = userEvent.setup();
    renderForm();

    await fillValidInvoice(user);

    expect(within(lineItems()[0]).getByRole("status", { name: "Amount" })).toHaveTextContent(
      "€21.00",
    );
    expect(total()).toHaveTextContent("€21.00");
  });

  it("adds a line and moves focus to it, and removes it again", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: "Add line item" }));
    expect(lineItems()).toHaveLength(2);
    expect(within(lineItems()[1]).getByLabelText("Description")).toHaveFocus();

    await user.type(within(lineItems()[1]).getByLabelText("Description"), "Second");
    await user.click(screen.getByRole("button", { name: "Remove line item 1" }));

    expect(lineItems()).toHaveLength(1);
    const remaining = within(lineItems()[0]).getByLabelText("Description");
    expect(remaining).toHaveValue("Second");
    expect(remaining).toHaveFocus();
  });

  it("moves focus to the previous line when the last line is removed", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: "Add line item" }));
    await user.click(screen.getByRole("button", { name: "Remove line item 2" }));

    expect(lineItems()).toHaveLength(1);
    expect(within(lineItems()[0]).getByLabelText("Description")).toHaveFocus();
  });

  it("stops at 50 line items and says why", async () => {
    const user = userEvent.setup();
    renderForm();
    const add = screen.getByRole("button", { name: "Add line item" });

    for (let count = 1; count < 50; count += 1) await user.click(add);

    expect(lineItems()).toHaveLength(50);
    expect(add).toBeDisabled();
    expect(screen.getByText("An invoice can have up to 50 line items.")).toBeInTheDocument();
  });

  it("sends every field to the server action, with line item fields in order", async () => {
    const user = userEvent.setup();
    createInvoiceAction.mockResolvedValue({ errors: {}, attempt: 1 });
    renderForm();

    await fillValidInvoice(user);
    await user.click(screen.getByRole("button", { name: "Add line item" }));
    const second = within(lineItems()[1]);
    await user.type(second.getByLabelText("Description"), "Hosting");
    await user.type(second.getByLabelText("Unit price (€)"), "5");
    await user.click(screen.getByRole("button", { name: "Create invoice" }));

    await waitFor(() => expect(createInvoiceAction).toHaveBeenCalledOnce());
    const data = createInvoiceAction.mock.calls[0][1];
    expect(data.get("clientName")).toBe("Harbor & Pine");
    expect(data.get("issueDate")).toBe("2026-06-01");
    expect(data.getAll("itemDescription")).toEqual(["Design", "Hosting"]);
    expect(data.getAll("itemQuantity")).toEqual(["2", "1"]);
    expect(data.getAll("itemUnitPrice")).toEqual(["10.50", "5"]);
  });

  it("shows server errors next to their fields and focuses a summary of them", async () => {
    const user = userEvent.setup();
    createInvoiceAction.mockResolvedValue({
      errors: {
        "lineItems.0.unitPrice": "Enter a unit price.",
        clientName: "Enter the client's name.",
      },
      attempt: 1,
    });
    renderForm();

    await user.click(screen.getByRole("button", { name: "Create invoice" }));

    const summary = await screen.findByRole("group", { name: "There are 2 problems with this invoice" });
    expect(summary).toHaveFocus();
    // Listed in page order, with line items named by position.
    expect(within(summary).getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Enter the client's name.",
      "Line item 1: Enter a unit price.",
    ]);

    const name = screen.getByLabelText("Name");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription("Enter the client's name.");
    expect(within(lineItems()[0]).getByLabelText("Unit price (€)")).toHaveAccessibleDescription(
      "Enter a unit price.",
    );

    await user.click(within(summary).getByRole("link", { name: "Enter the client's name." }));
    expect(name).toHaveFocus();
  });

  it("hides line item errors once lines are added or removed, as they no longer line up", async () => {
    const user = userEvent.setup();
    createInvoiceAction.mockResolvedValue({
      errors: { "lineItems.0.description": "Enter a description." },
      attempt: 1,
    });
    renderForm();
    await user.click(screen.getByRole("button", { name: "Create invoice" }));
    await screen.findByRole("group", { name: "There is 1 problem with this invoice" });

    await user.click(screen.getByRole("button", { name: "Add line item" }));

    expect(screen.queryByText("Enter a description.")).not.toBeInTheDocument();
    expect(within(lineItems()[0]).getByLabelText("Description")).not.toHaveAttribute(
      "aria-invalid",
    );
  });

  it("disables the submit button while the invoice is being created", async () => {
    const user = userEvent.setup();
    const result = deferredResult();
    createInvoiceAction.mockReturnValue(result.promise);
    renderForm();

    await user.click(screen.getByRole("button", { name: "Create invoice" }));

    expect(await screen.findByRole("button", { name: "Creating invoice…" })).toBeDisabled();
    // Positional errors from this submit must still match the lines.
    expect(screen.getByRole("button", { name: "Add line item" })).toBeDisabled();

    await result.settle();
    expect(screen.getByRole("button", { name: "Add line item" })).toBeEnabled();
  });

  it("keeps what was typed when the server rejects the form", async () => {
    const user = userEvent.setup();
    createInvoiceAction.mockResolvedValue({
      errors: { clientEmail: "Enter an email address like name@example.com." },
      attempt: 1,
    });
    renderForm();
    await fillValidInvoice(user);

    await user.click(screen.getByRole("button", { name: "Create invoice" }));
    await screen.findByRole("group", { name: "There is 1 problem with this invoice" });

    expect(screen.getByLabelText("Name")).toHaveValue("Harbor & Pine");
    expect(within(lineItems()[0]).getByLabelText("Description")).toHaveValue("Design");
    expect(within(lineItems()[0]).getByLabelText("Unit price (€)")).toHaveValue("10.50");
    expect(total()).toHaveTextContent("€21.00");
  });

  it("lists an error for a line that no longer exists as text, not a dead link", async () => {
    const user = userEvent.setup();
    createInvoiceAction.mockResolvedValue({
      errors: { "lineItems.4.description": "Enter a description." },
      attempt: 1,
    });
    renderForm();

    await user.click(screen.getByRole("button", { name: "Create invoice" }));
    const summary = await screen.findByRole("group", { name: "There is 1 problem with this invoice" });

    expect(summary).toHaveTextContent("Line item 5: Enter a description.");
    expect(within(summary).queryByRole("link")).not.toBeInTheDocument();
  });

  it("starts fresh when hidden after a successful submit, as after the redirect", async () => {
    const user = userEvent.setup();
    // A successful action redirects and never returns to the form; here it
    // settles only after the form was hidden.
    const result = deferredResult();
    createInvoiceAction.mockReturnValue(result.promise);
    const form = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <InvoiceForm defaultIssueDate="2026-06-01" defaultDueDate="2026-06-15" />
      </Activity>
    );
    const { rerender } = render(form("visible"));

    await fillValidInvoice(user);
    await user.click(screen.getByRole("button", { name: "Create invoice" }));
    await screen.findByRole("button", { name: "Creating invoice…" });

    act(() => rerender(form("hidden")));
    act(() => rerender(form("visible")));

    expect(screen.getByLabelText("Name")).toHaveValue("");
    await result.settle();
    expect(screen.getByRole("button", { name: "Create invoice" })).toBeEnabled();
  });

  it("keeps an unsubmitted draft when hidden", async () => {
    const user = userEvent.setup();
    const form = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <InvoiceForm defaultIssueDate="2026-06-01" defaultDueDate="2026-06-15" />
      </Activity>
    );
    const { rerender } = render(form("visible"));

    await user.type(screen.getByLabelText("Name"), "Draft client");
    act(() => rerender(form("hidden")));
    act(() => rerender(form("visible")));

    expect(screen.getByLabelText("Name")).toHaveValue("Draft client");
  });
});
