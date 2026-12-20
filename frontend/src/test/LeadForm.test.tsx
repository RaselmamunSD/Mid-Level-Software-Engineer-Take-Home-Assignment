import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LeadForm } from "../components/LeadForm";

describe("LeadForm", () => {
  it("shows validation errors when required fields are empty", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<LeadForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /create lead/i }));

    expect(await screen.findByText(/full name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/message must be at least 5 characters/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits valid lead payload", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<LeadForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText(/full name/i), "Jane Doe");
    await user.type(screen.getByLabelText(/email address/i), "jane@acme.com");
    await user.type(screen.getByLabelText(/customer message/i), "Interested in enterprise plan.");
    await user.click(screen.getByRole("button", { name: /create lead/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Jane Doe",
          email: "jane@acme.com",
          message: "Interested in enterprise plan.",
          status: "New",
          analyze_with_ai: true,
        })
      );
    });
  });
});
