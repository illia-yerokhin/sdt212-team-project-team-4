"use client";

import React from "react";
import { ConfirmDialog } from "../ConfirmDialog";

interface DeleteProfileDialogProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteProfileDialog({ isOpen, onConfirm, onCancel }: DeleteProfileDialogProps) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      title="Delete CV Profile"
      message="Are you sure you want to delete your profile? All personal information, sections, and entries will be permanently removed from this browser. This action cannot be undone."
      confirmLabel="Delete Profile"
      isDestructive={true}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
