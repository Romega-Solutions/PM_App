import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import { sanitizePhotoForUpload } from "../privateImageUpload";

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
});
