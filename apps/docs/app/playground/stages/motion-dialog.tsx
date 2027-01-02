"use client";

import { MotionDialog } from "easecraft";
import { useState } from "react";

import { getDialogStyles } from "../definitions/motion-dialog";
import type { StageProps } from "./stage";

/** Smaller than the frame it opens in, which stands in for the window. */
const contentStyle = { maxHeight: "100%" } as const;

export function MotionDialogStage({ frame, motion, settings, take }: StageProps<"motion-dialog">) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(take.count);
  const { overlayStyle, positionerStyle } = getDialogStyles(settings.place, settings.backdrop);

  // Replay opens it. Tuning it does not, since a dialog would cover the settings' own effect.
  if (take.count !== seen) {
    setSeen(take.count);
    setOpen(take.asked);
  }

  return (
    <div className="bench-dialog">
      <p className="bench-line">You wrote this late last night.</p>
      <MotionDialog
        {...motion}
        closeClassName="doc-button"
        contentClassName="bench-dialog-content"
        contentStyle={contentStyle}
        open={open}
        overlayStyle={overlayStyle ?? {}}
        portalContainer={frame}
        positionerStyle={positionerStyle ?? {}}
        trigger={
          <button className="doc-button doc-button-primary" type="button">
            {settings.trigger}
          </button>
        }
        onOpenChange={setOpen}
      >
        <button
          className="doc-button doc-button-primary"
          type="button"
          onClick={() => {
            setOpen(false);
          }}
        >
          Delete it
        </button>
      </MotionDialog>
    </div>
  );
}
