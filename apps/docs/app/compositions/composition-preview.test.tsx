// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CompositionPreview } from "./composition-preview";

afterEach(() => {
  cleanup();
});

describe("onboarding preview", () => {
  it.each([false, true])(
    "keeps profile and workspace drafts independent through repeated visits (reduced motion: %s)",
    (reducedMotion) => {
      const view = render(
        <CompositionPreview reducedMotion={reducedMotion} slug="onboarding-progress-sequence" />,
      );
      function edit(label: string, value: string) {
        fireEvent.change(view.getByLabelText(label), { target: { value } });
      }
      function navigate(name: "Back" | "Continue") {
        const button = view.getByRole("button", { name });
        button.focus();
        fireEvent.click(button);
        expect(document.activeElement).toBe(view.getByRole("tabpanel"));
      }

      expect(view.getByLabelText("Display name")).toHaveProperty("value", "Avery Stone");
      edit("Display name", "Profile draft");
      edit("Role", "Engineering");
      navigate("Continue");

      expect(view.getByLabelText("Workspace name")).toHaveProperty("value", "Northstar Studio");
      expect(view.getByLabelText("Team size")).toHaveProperty("value", "2-10 people");
      edit("Workspace name", "Workspace draft");
      edit("Team size", "11-50 people");
      navigate("Back");

      expect(view.getByLabelText("Display name")).toHaveProperty("value", "Profile draft");
      expect(view.getByLabelText("Role")).toHaveProperty("value", "Engineering");
      edit("Display name", "Revised profile");
      navigate("Continue");
      expect(view.getByLabelText("Workspace name")).toHaveProperty("value", "Workspace draft");
      expect(view.getByLabelText("Team size")).toHaveProperty("value", "11-50 people");
      edit("Workspace name", "");
      navigate("Back");
      expect(view.getByLabelText("Display name")).toHaveProperty("value", "Revised profile");
      navigate("Continue");
      expect(view.getByLabelText("Workspace name")).toHaveProperty("value", "");
    },
  );

  it("retains the invitation through completion and direct step changes, but not a new flow", () => {
    const preview = <CompositionPreview reducedMotion slug="onboarding-progress-sequence" />;
    const view = render(preview);
    fireEvent.click(view.getByRole("tab", { name: /Team/ }));
    const email = view.getByLabelText("Teammate email");
    expect(email).toHaveProperty("value", "");
    fireEvent.change(email, { target: { value: "invite@example.test" } });
    fireEvent.click(view.getByRole("button", { name: "Continue" }));
    fireEvent.click(view.getByRole("button", { name: "Finish setup" }));
    expect(view.getByRole("button", { name: "Setup complete" })).toBeTruthy();

    fireEvent.click(view.getByRole("tab", { name: /Profile/ }));
    fireEvent.click(view.getByRole("tab", { name: /Team/ }));
    expect(view.getByLabelText("Teammate email")).toHaveProperty("value", "invite@example.test");

    view.unmount();
    const fresh = render(preview);
    fireEvent.click(fresh.getByRole("tab", { name: /Team/ }));
    expect(fresh.getByLabelText("Teammate email")).toHaveProperty("value", "");
  });
});
