import { notFound } from "next/navigation";
import { PostsUnavailableError } from "@/lib/posts";

/**
 * Runs a post/tag lookup from a dynamic route. Valid pages are prerendered, so when the posts
 * folder is unavailable (Cloudflare Workers, request time) the requested slug is not one of
 * them: answer 404 instead of crashing with a 500. Other errors are rethrown.
 */
export async function orNotFound<T>(lookup: () => Promise<T>): Promise<T> {
  try {
    return await lookup();
  } catch (error) {
    if (error instanceof PostsUnavailableError) notFound();
    throw error;
  }
}
