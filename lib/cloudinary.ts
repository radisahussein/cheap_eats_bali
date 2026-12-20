import { v2 as cloudinary } from "cloudinary";
import { CLOUDINARY_FOLDER, PHOTO_FORMATS } from "./constants";
import { env } from "./env";

/**
 * Parameters the browser needs to upload one photo straight to Cloudinary. The secret
 * stays here; the folder and allowed formats are part of the signature, so the browser cannot change them.
 */
export function signUpload(now = Date.now()) {
  const { NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY } = env;
  if (
    !NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    !CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    throw new Error("Cloudinary is not configured.");
  }
  const params = {
    allowed_formats: PHOTO_FORMATS.join(","),
    folder: CLOUDINARY_FOLDER,
    timestamp: Math.floor(now / 1000),
  };
  return {
    ...params,
    cloudName: NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    signature: cloudinary.utils.api_sign_request(
      params,
      env.CLOUDINARY_API_SECRET,
    ),
  };
}

/** True for a photo that this app's own signed upload could have produced. */
export function isOwnUpload(photo: { publicId: string; url: string }) {
  const cloud = env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  return (
    cloud !== undefined &&
    photo.publicId.startsWith(`${CLOUDINARY_FOLDER}/`) &&
    photo.url.startsWith(`https://res.cloudinary.com/${cloud}/`)
  );
}
