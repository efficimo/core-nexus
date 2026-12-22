import { errorMessage } from "@core-nexus/utils/errorMessage";

/** Why YouTrack could not be read. A fetch that never got an answer is a TypeError: network, or CORS. */
export function describeError(e: unknown): string {
  if (e instanceof TypeError) {
    return "YouTrack cannot be reached: network, or this origin is missing from YouTrack's Resource Sharing.";
  }
  return errorMessage(e);
}
