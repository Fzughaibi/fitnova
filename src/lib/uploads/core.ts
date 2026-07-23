import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { getSessionUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const f = createUploadthing();

export const uploadRouter = {
  avatar: f({ image: { maxFileSize: "2MB", maxFileCount: 1 } })
    .middleware(async () => {
      const userId = await getSessionUserId();
      if (!userId) throw new UploadThingError("Login required");
      return { userId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const avatarUrl = file.ufsUrl ?? file.url;
      await prisma.user.update({ where: { id: metadata.userId }, data: { avatarUrl } });
      return { avatarUrl };
    }),

  // Attached to AI Coach chat messages — no DB write here, the URL is stored on the
  // CoachMessage row itself when the message is sent (src/app/api/coach/chat/route.ts).
  coachImage: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async () => {
      const userId = await getSessionUserId();
      if (!userId) throw new UploadThingError("Login required");
      return { userId };
    })
    .onUploadComplete(async ({ file }) => {
      const imageUrl = file.ufsUrl ?? file.url;
      return { imageUrl };
    }),

  // AI meal-photo scan (src/actions/food.ts analyzeMealPhotoAction) — no DB write, the URL
  // is only used for the one-off vision call and never persisted.
  mealScanImage: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async () => {
      const userId = await getSessionUserId();
      if (!userId) throw new UploadThingError("Login required");
      return { userId };
    })
    .onUploadComplete(async ({ file }) => {
      const imageUrl = file.ufsUrl ?? file.url;
      return { imageUrl };
    }),
} satisfies FileRouter;

export type UploadRouter = typeof uploadRouter;
