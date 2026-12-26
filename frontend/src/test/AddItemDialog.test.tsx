import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AuthProvider } from "@/contexts/AuthContext";
import { AddItemDialog } from "@/components/inventory/AddItemDialog";
import { api } from "@/lib/api";

// jsdom has no URL.createObjectURL, which the photo previews use.
URL.createObjectURL = vi.fn(() => "blob:test");
URL.revokeObjectURL = vi.fn();

function addPhoto(fileName = "camera.png") {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [new File(["x"], fileName, { type: "image/png" })] } });
}

function openDialogWithPhoto() {
  render(
    <AuthProvider>
      <AddItemDialog onAdd={vi.fn()} />
    </AuthProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: /add item/i }));
  addPhoto();
}

const camera = {
  name: "Vintage film camera",
  category: "Collectibles",
  description: "A 35mm camera.",
  estimatedValue: 120,
};
const lamp = {
  name: "Brass desk lamp",
  category: "Furniture",
  description: "A small lamp.",
  estimatedValue: 40,
};

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("AI suggestions in the Add Item dialog", () => {
  it("fills the form with the suggestion", async () => {
    vi.spyOn(api, "suggestFromPhoto").mockResolvedValue({
      name: "Vintage film camera",
      category: "Collectibles",
      description: "A 35mm camera.",
      estimatedValue: 120,
    });
    openDialogWithPhoto();

    fireEvent.click(screen.getByRole("button", { name: "Suggest details with AI" }));

    expect(await screen.findByDisplayValue("Vintage film camera")).toBeInTheDocument();
    expect(screen.getByDisplayValue("A 35mm camera.")).toBeInTheDocument();
    expect(screen.getByDisplayValue("120")).toBeInTheDocument();
  });

  it("does not overwrite a name the user already typed", async () => {
    vi.spyOn(api, "suggestFromPhoto").mockResolvedValue({
      name: "Vintage film camera",
      category: "Collectibles",
      description: "",
      estimatedValue: 0,
    });
    openDialogWithPhoto();
    fireEvent.change(screen.getByLabelText("Name *"), { target: { value: "Grandpa's camera" } });

    fireEvent.click(screen.getByRole("button", { name: "Suggest details with AI" }));

    expect(await screen.findByDisplayValue("Grandpa's camera")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("Vintage film camera")).not.toBeInTheDocument();
  });

  it("takes back the suggestion when its photo is removed", async () => {
    vi.spyOn(api, "suggestFromPhoto").mockResolvedValue(camera);
    openDialogWithPhoto();
    fireEvent.click(screen.getByRole("button", { name: "Suggest details with AI" }));
    await screen.findByDisplayValue("Vintage film camera");

    fireEvent.click(screen.getByRole("button", { name: "Remove photo" }));

    expect(screen.getByLabelText("Name *")).toHaveValue("");
    expect(screen.queryByDisplayValue("A 35mm camera.")).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue("120")).not.toBeInTheDocument();
  });

  it("replaces the old suggestion for a new photo but keeps the user's edits", async () => {
    const suggest = vi.spyOn(api, "suggestFromPhoto").mockResolvedValueOnce(camera).mockResolvedValueOnce(lamp);
    openDialogWithPhoto();
    fireEvent.click(screen.getByRole("button", { name: "Suggest details with AI" }));
    await screen.findByDisplayValue("Vintage film camera");
    fireEvent.change(screen.getByDisplayValue("A 35mm camera."), { target: { value: "My own notes" } });

    fireEvent.click(screen.getByRole("button", { name: "Remove photo" }));
    addPhoto("lamp.png");
    fireEvent.click(screen.getByRole("button", { name: "Suggest details with AI" }));

    expect(await screen.findByDisplayValue("Brass desk lamp")).toBeInTheDocument();
    expect(screen.getByDisplayValue("40")).toBeInTheDocument();
    expect(screen.getByDisplayValue("My own notes")).toBeInTheDocument();
    expect(suggest).toHaveBeenCalledTimes(2);
  });

  it("shows the error message when the suggestion fails", async () => {
    vi.spyOn(api, "suggestFromPhoto").mockRejectedValue(
      new Error("AI suggestions are busy right now. Try again in a minute."),
    );
    openDialogWithPhoto();

    fireEvent.click(screen.getByRole("button", { name: "Suggest details with AI" }));

    expect(await screen.findByText(/busy right now/)).toBeInTheDocument();
  });

  it("uses the demo route in demo mode", async () => {
    localStorage.setItem("inventoryDemoMode", "true");
    const suggest = vi.spyOn(api, "suggestFromPhoto").mockResolvedValue(camera);
    openDialogWithPhoto();

    fireEvent.click(screen.getByRole("button", { name: "Suggest details with AI" }));

    expect(await screen.findByDisplayValue("Vintage film camera")).toBeInTheDocument();
    expect(suggest).toHaveBeenCalledWith(expect.any(File), true);
  });
});
