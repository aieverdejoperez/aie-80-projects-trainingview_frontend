import { getFeaturedPost, getRegularPosts } from "@/lib/data/mdx";
import { BlogHubView } from "./blog-hub-view";

export const metadata = {
	title: "Blog | TrainingView",
	description:
		"Conocimiento deportivo aplicado. Plantillas, casos, periodización, producto e industria.",
};

export default async function BlogHubPage() {
	const [featuredPost, regularPosts] = await Promise.all([
		getFeaturedPost(),
		getRegularPosts(),
	]);

	return (
		<BlogHubView
			posts={regularPosts}
			featuredPost={featuredPost}
			currentCategory="all"
		/>
	);
}
