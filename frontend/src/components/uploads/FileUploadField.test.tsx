import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FileUploadField } from "@/components/uploads/FileUploadField";
import type { UploadedAttachment } from "@/hooks/usePresignedUpload";

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("FileUploadField", () => {
  it("blocks unsupported file types before attempting upload", async () => {
    const onChange = vi.fn();
    renderWithQuery(<FileUploadField value={null} onChange={onChange} />);

    const input = document.getElementById("secure-file-upload") as HTMLInputElement;
    const badFile = new File(["malicious"], "payload.exe", {
      type: "application/x-msdownload",
    });

    fireEvent.change(input, { target: { files: [badFile] } });

    expect(await screen.findByText(/Unsupported file type/i)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("uploads valid PDF in dev mock mode and allows removal", async () => {
    const onChange = vi.fn();

    const { rerender } = renderWithQuery(
      <FileUploadField value={null} onChange={onChange} />
    );

    const input = document.getElementById("secure-file-upload") as HTMLInputElement;
    const pdfFile = new File(["%PDF-1.4 sample"], "verification doc.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(input, { target: { files: [pdfFile] } });

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    const uploaded = onChange.mock.calls[0][0] as UploadedAttachment;
    expect(uploaded.fileName).toBe("verification_doc.pdf");

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <FileUploadField value={uploaded} onChange={onChange} />
      </QueryClientProvider>
    );

    expect(screen.getByText("verification_doc.pdf")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Remove/i }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
