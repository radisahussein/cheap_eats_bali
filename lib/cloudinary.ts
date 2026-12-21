import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { CLOUDINARY_FOLDER, PHOTO_FORMATS } from "./constants";
import { env } from "./env";
import type { PlacePhoto } from "./validations/place";

/**
 * Ties a photo id to the person it was signed for. It depends on a fresh nonce too, so the photos of one
 * person, an anonymous review's among them, share nothing that links them.
 */
const photoMac = (secret: string, userId: string, nonce: string) =>
  createHmac("sha256", secret)
    .update(`${userId}:${nonce}`)
    .digest("hex")
    .slice(0, 32);

/**
 * Parameters the browser needs to upload one photo straight to Cloudinary. The secret
 * stays here; the allowed formats and a fresh public id are part of the signature, so the browser cannot
 * change them and replaying one signature only overwrites the same asset.
 */
export function signUpload(userId: string, now = Date.now()) {
  const {
    NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: secret,
  } = env;
  if (!NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !secret) {
    throw new Error("Cloudinary is not configured.");
  }
  const nonce = randomUUID();
  const params = {
    allowed_formats: PHOTO_FORMATS.join(","),
    public_id: `${CLOUDINARY_FOLDER}/${nonce}_${photoMac(secret, userId, nonce)}`,
    timestamp: Math.floor(now / 1000),
  };
  return {
    ...params,
    cloudName: NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    signature: cloudinary.utils.api_sign_request(params, secret),
  };
}

/** Whether this person may attach the photo: only an id signUpload signed for them, never another person's upload. */
export function uploadedBy(userId: string, { publicId }: PlacePhoto) {
  const secret = env.CLOUDINARY_API_SECRET;
  if (!secret) return false;
  const [nonce, mac = ""] = publicId
    .slice(CLOUDINARY_FOLDER.length + 1)
    .split("_");
  const expected = photoMac(secret, userId, nonce);
  return (
    mac.length === expected.length &&
    timingSafeEqual(Buffer.from(mac), Buffer.from(expected))
  );
}

/** Resized delivery: the original can be 5 MB, a phone needs far less. */
const PHOTO_TRANSFORM = "f_auto,q_auto,c_limit,w_1200";

/** The address of an uploaded photo, built here so the browser never chooses what gets shown. */
export function photoUrl(publicId: string) {
  return `https://res.cloudinary.com/${env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/${PHOTO_TRANSFORM}/${publicId}`;
}

/** The place_images rows for photos the browser uploaded; it sends only the signed id, never the address. */
export const photoRows = (
  photos: PlacePhoto[],
  owner: { placeId: string; reviewId?: string; userId: string },
) =>
  photos.map(({ publicId }) => ({
    ...owner,
    cloudinaryId: publicId,
    url: photoUrl(publicId),
  }));
