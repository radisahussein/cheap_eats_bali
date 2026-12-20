import { signPhotoUpload } from "./actions/places";
import { MAX_PHOTO_BYTES } from "./constants";
import type { PlacePhoto } from "./validations/place";

const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const isUploadable = (file: File) =>
  UPLOAD_TYPES.includes(file.type) && file.size <= MAX_PHOTO_BYTES;

/** Uploads one photo straight to Cloudinary with parameters signed on the server, reporting progress from 0 to 1. */
export async function uploadPhoto(
  file: File,
  onProgress: (fraction: number) => void,
): Promise<PlacePhoto> {
  const signed = await signPhotoUpload();
  if (!signed.success) throw new Error(signed.error);
  const {
    cloudName,
    apiKey,
    signature,
    timestamp,
    public_id,
    allowed_formats,
  } = signed.data;
  const body = new FormData();
  body.set("file", file);
  body.set("api_key", apiKey);
  body.set("timestamp", String(timestamp));
  body.set("signature", signature);
  body.set("public_id", public_id);
  body.set("allowed_formats", allowed_formats);

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    );
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onerror = () => reject(new Error("Upload failed."));
    request.onload = () => {
      try {
        const result = JSON.parse(request.responseText);
        if (request.status !== 200) throw new Error(result.error?.message);
        resolve({ publicId: result.public_id });
      } catch {
        reject(new Error("Upload failed."));
      }
    };
    request.send(body);
  });
}
