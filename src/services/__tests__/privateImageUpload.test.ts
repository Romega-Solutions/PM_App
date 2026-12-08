import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import {
  sanitizePhotoForUpload,
  sanitizeVerificationPhotoForUpload,
} from "../privateImageUpload";

describe("sanitizePhotoForUpload", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({
      exists: true,
      size: 1024,
    });
  });

  it("re-encodes HEIC as JPEG so metadata is not copied", async () => {
    const result = await sanitizePhotoForUpload("file:///photo.heic");

    expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
      "file:///photo.heic",
      [],
      { compress: 0.9, format: "jpeg" },
    );
    expect(result).toEqual({
      uri: "file:///photo.heic",
      extension: "jpg",
      contentType: "image/jpeg",
    });
  });

  it("rejects an 11 MB photo before re-encoding", async () => {
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({
      exists: true,
      size: 11 * 1024 * 1024,
    });

    await expect(sanitizePhotoForUpload("file:///large.jpg")).rejects.toThrow(
      "smaller than 10 MB",
    );
    expect(ImageManipulator.manipulateAsync).not.toHaveBeenCalled();
  });

  it("rejects GIF uploads", async () => {
    await expect(sanitizePhotoForUpload("file:///animated.gif")).rejects.toThrow(
      "JPEG, PNG, WebP, or HEIC",
    );
    expect(ImageManipulator.manipulateAsync).not.toHaveBeenCalled();
  });

  it("resizes and compresses an ID photo below the 1 MB OCR limit", async () => {
    (FileSystem.getInfoAsync as jest.Mock)
      .mockResolvedValueOnce({ exists: true, size: 5 * 1024 * 1024 })
      .mockResolvedValueOnce({ exists: true, size: 2 * 1024 * 1024 })
      .mockResolvedValueOnce({ exists: true, size: 900 * 1024 });
    (ImageManipulator.manipulateAsync as jest.Mock)
      .mockResolvedValueOnce({
        uri: "file:///sanitized-1.jpg",
        width: 2400,
        height: 1800,
      })
      .mockResolvedValueOnce({
        uri: "file:///sanitized-2.jpg",
        width: 2400,
        height: 1800,
      })
      .mockResolvedValueOnce({
        uri: "file:///ocr-ready.jpg",
        width: 1600,
        height: 1200,
      });

    await expect(
      sanitizeVerificationPhotoForUpload("file:///passport.heic"),
    ).resolves.toEqual({
      uri: "file:///ocr-ready.jpg",
      extension: "jpg",
      contentType: "image/jpeg",
    });

    expect(ImageManipulator.manipulateAsync).toHaveBeenLastCalledWith(
      "file:///sanitized-2.jpg",
      [{ resize: { width: 1600 } }],
      { compress: 0.75, format: "jpeg" },
    );
  });
});
