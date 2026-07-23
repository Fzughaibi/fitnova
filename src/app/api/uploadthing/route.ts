import { createRouteHandler } from "uploadthing/next";
import { uploadRouter } from "@/lib/uploads/core";

export const { GET, POST } = createRouteHandler({ router: uploadRouter });
