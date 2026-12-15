import type { Metadata } from "next";
import { BPaper } from "@/components/surfaces/BPaper";
import { Container } from "@/components/layout/Container";
import { PostsIndexClient } from "@/components/posts/PostsIndexClient";
import { getAllPosts, getAllTags } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Writing",
  description:
    "Writing on DevRel, DevEx, community, coffee, and the occasional rant.",
  alternates: {
    canonical: "/posts",
  },
};

export default async function WritingIndexPage() {
  const posts = await getAllPosts();
  const tags = await getAllTags();

  return (
    <BPaper>
      <Container className="page-pad-standard">
        <PostsIndexClient posts={posts} tags={tags} />
      </Container>
    </BPaper>
  );
}
